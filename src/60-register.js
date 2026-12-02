    /* ------------------------------------------------------------------ *
     * Sidebar icon
     * ------------------------------------------------------------------ */

    function TopologyGlyph(props) {
      const size = (props && props.size) || 18;
      return h(
        'svg',
        { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true, style: { display: 'block' } },
        h('path', { d: 'M5 6.5h14M5 6.5v11M5 17.5h14M19 6.5v11', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
        h('rect', { x: 3.6, y: 4, width: 4.4, height: 4.4, rx: 1, fill: 'currentColor', opacity: 0.9 }),
        h('rect', { x: 16, y: 4, width: 4.4, height: 4.4, rx: 1, fill: 'currentColor', opacity: 0.55 }),
        h('rect', { x: 3.6, y: 15.6, width: 4.4, height: 4.4, rx: 1, fill: 'currentColor', opacity: 0.55 }),
        h('rect', { x: 16, y: 15.6, width: 4.4, height: 4.4, rx: 1, fill: 'currentColor', opacity: 0.9 }),
      );
    }

    function PanelIcon(props) {
      const size = (props && props.size) || 18;
      return h(
        'span',
        { style: { display: 'inline-flex', color: props && props.active ? 'var(--dsw-alias-brand-primary)' : 'inherit' } },
        h(TopologyGlyph, { size }),
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const t = makeTranslator(ctx);

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            { name: 'sidebar.panellist', id: 'posf-studio', order: 14, label: () => t('label') },
            PanelIcon,
          ),
        );
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: 'posf-studio' }, () => h(StudioPage, { t })),
        );
      },
    };
  },
});
