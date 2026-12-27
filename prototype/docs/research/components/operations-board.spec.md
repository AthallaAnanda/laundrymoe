# OperationsBoard

Target `src/workspace/OperationsBoard.tsx`; screenshot reference `gr8r-taskmanagement.vercel.app/board-1440.png`. Click-driven board/list/search/filter/detail. Parent shell spec provides extracted appearance: 284px columns, 12px gap, card 8px radius/10px12px padding, #e9e7e2 borders, white card over #f7f6f3. Actual LaundryMoe adaptation uses Inter/red and readable touch controls.

DOM: header/count → board/list selector,attention/search → completed toggle → horizontal board of stage columns or flat list. Each card shows code/customer/services/count/custody/payment/blocked reason/next owner. Contents are current real prototype orders, not reference project text. No generic task creation, unrestricted movement, or duplicated status store.

Stages: waiting,pickup,intake,care,ready,delivery,done. Payment is independent. Search includes label display code. Attention prioritizes physical return/discrepancy,failedvisits,repeatQC,readyunpaid,ready-paid-unscheduled,branchrelease. Card opens branch-scoped order drawer. Completed hidden by default.

Desktop1440 horizontal columns with bounded independent vertical scrolling;768same board with tablet drawer shell;390supports list and native horizontal scroll. Hover lift1px/180ms,shadow140ms; reducedmotion none. Assets: Lucide icons only, official brand supplied by shell.
