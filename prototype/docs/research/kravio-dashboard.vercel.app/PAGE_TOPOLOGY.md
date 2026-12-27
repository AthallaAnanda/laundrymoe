# Sidebar topology

1. Existing prototype toolbar remains the application chrome (44px desktop, 56px narrow screen).
2. Internal workspace has a width-animated sidebar wrapper and flexing main body.
3. Sidebar interior: brand/collapse control; search shortcut; scrollable primary links and independent expandable menu groups; customer-switch/profile footer.
4. Desktop sidebar is in layout and sticky. Tablet/mobile sidebar is a fixed left overlay below chrome with a sibling fading backdrop. Header exposes an open control whenever sidebar is hidden.
5. Main header keeps branch/account controls and existing main-content geometry. Desktop reopen control is placed in a reserved header slot in collapsed state.
6. Overlay navigation sits above content and below existing workspace modals. Navigation can open search modal without Escape dismissing both layers.

All sidebar transitions are click-driven, hover is cosmetic, and scrolling only changes visible navigation items. Main dashboard sections are outside this task's scope.
