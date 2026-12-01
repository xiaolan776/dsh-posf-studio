/**
 * Local `defineTool` equivalent — route A requires zero bare specifiers, so the
 * bundle cannot `import { defineTool } from '@deepseek-ai/dsh-tools'`.
 *
 * `ctx.tools.register(definition)` only enforces: `output = { schema, render }`
 * (render is a function, schema is a supported JSON Schema), a non-reserved
 * `name`, and a positive `timeoutMs` when present. `defineTool` itself just
 * compiles a parameter DSL into JSON Schema + a validator, so this module does
 * the same for the flat parameter shapes these tools need.
 *
 * Verified against the installed `@deepseek-ai/dsh-tools/lib/index.js`
 * (`defineTool` at ~line 838, `ToolRuntime.register` at ~line 2878).
 */

/** JSON Schema type check for one value against one supported type name. */
function matchesType(value, type) {
  switch (type) {
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'array':
      return Array.isArray(value);
    case 'object':
      return value !== null && typeof value === 'object' && !Array.isArray(value);
    case 'null':
      return value === null;
    default:
      return true;
  }
}

/**
 * Validate arguments against the flat JSON Schema subset used by this bundle.
 * @returns Human-readable violations; empty means valid.
 */
export function validateArguments(schema, args) {
  const violations = [];
  if (!schema || typeof schema !== 'object') return violations;
  const value = args ?? {};
  if (schema.type !== undefined && !matchesType(value, schema.type)) {
    return [`expected ${schema.type}, received ${Array.isArray(value) ? 'array' : typeof value}`];
  }
  if (schema.type !== 'object') return violations;
  const properties = schema.properties ?? {};
  for (const name of schema.required ?? []) {
    if (value[name] === undefined) violations.push(`${name} is required`);
  }
  for (const [name, propertySchema] of Object.entries(properties)) {
    const current = value[name];
    if (current === undefined) continue;
    if (propertySchema.type !== undefined && !matchesType(current, propertySchema.type)) {
      violations.push(`${name} must be ${propertySchema.type}`);
      continue;
    }
    if (Array.isArray(propertySchema.enum) && !propertySchema.enum.includes(current)) {
      violations.push(`${name} must be one of ${propertySchema.enum.map((entry) => JSON.stringify(entry)).join(', ')}`);
    }
    if (typeof current === 'number') {
      if (typeof propertySchema.minimum === 'number' && current < propertySchema.minimum) {
        violations.push(`${name} must be >= ${propertySchema.minimum}`);
      }
      if (typeof propertySchema.maximum === 'number' && current > propertySchema.maximum) {
        violations.push(`${name} must be <= ${propertySchema.maximum}`);
      }
    }
  }
  if (schema.additionalProperties === false) {
    for (const name of Object.keys(value)) {
      if (!Object.hasOwn(properties, name)) violations.push(`unknown argument "${name}"`);
    }
  }
  return violations;
}

/**
 * Build a registry-ready tool definition whose argument schema is plain JSON Schema.
 * @param options - `{ name, description, parameters, output, execute, timeoutMs? }`.
 * @returns the definition object `ctx.tools.register` accepts.
 */
export function defineTool(options) {
  const { name, description, parameters, output, execute, timeoutMs } = options;
  if (typeof name !== 'string' || name.length === 0) throw new TypeError('defineTool: name is required');
  if (typeof description !== 'string' || description.length === 0) throw new TypeError(`defineTool(${name}): description is required`);
  if (output === undefined || typeof output !== 'object' || typeof output.render !== 'function') {
    throw new TypeError(`defineTool(${name}): output must be { schema, render }`);
  }
  if (typeof output.schema !== 'object' || output.schema === null) {
    throw new TypeError(`defineTool(${name}): output.schema must be a JSON Schema object`);
  }
  if (timeoutMs !== undefined && (!Number.isFinite(timeoutMs) || timeoutMs <= 0)) {
    throw new TypeError(`defineTool(${name}): timeoutMs must be a positive finite number`);
  }
  if (typeof execute !== 'function') throw new TypeError(`defineTool(${name}): execute must be a function`);

  return {
    name,
    description,
    parameters,
    output,
    ...(timeoutMs === undefined ? {} : { timeoutMs }),
    async execute(args, exec) {
      const violations = validateArguments(parameters, args);
      if (violations.length > 0) throw new Error(`${name}: invalid arguments — ${violations.join('; ')}`);
      return execute(args ?? {}, exec);
    },
  };
}
