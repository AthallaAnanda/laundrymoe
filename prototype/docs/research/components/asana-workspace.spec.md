# Asana shell and permission-aware work surfaces

Targets Workspace.tsx,workspace.css,accessPolicy.ts,OperationsBoard.tsx,OrderWorkspaceDetail.tsx,Production.tsx,OrdersPanel.tsx. Screens mapping docs/research/asana-rbac/SCREEN_MAPPING.md; fullresolution assets docs/design-references/mobbin-asana-rbac.

Appearance derived from screenshots,not claiming sourceCSS: charcoal sidebar#2e2e30,width240px,whitemain,thin#edeae9 borders,gray#f9f8f8 columns284px,gap12px,cards6pxradius,pad12px,redLaundryMoe primary,Interfont. Project-styletitle icon,underlineviewtabs,compacttoolsandchips,min44pxtouch. Detail620pxright desktop/fullwidthmobile. LocalcomputedCSSsavedafterQA. Clickview/filter/nav/detail;nativeindependentscroll,no Lenis/scrolltabs.

Accountidentity separatefromrole;allowedbranchesonly;unionpermissionsatbranch. 'all' readonlyaggregate of allowedrecords. Navigationusesmodulepermission. Driver modeavailablevisits.read separatecustomer-style520mobile. Dashboardmine/teamattention,eligibleowners,nextactionpermission and missingstaffcoverage. Financialnominalonlyinvoices.read/reports.finance. Auditonlyaudit.read. No staff.role selection for privileges.

Boardfilter all/mine/attention,status/service/assignee/date/method/paymentauthorized,activechips/reset/count; List/Board. DatesusestoredISOvaluesonly withunknownlabel;don'tinventETA. Productionsteppermission eachbutton;QCindependent ofpacking,andworkerownQCallowed. Reassign actualeligibleusers via guardedcommands;disabledreasonvisible.

DrawerreferencesAsana detailactivity;authorizedsections and actions;QRvalidatesidentityandorderpermission ratherthanadminname;stalepermissionrevocation closes/hidesrightsectionswithoutchangingbusinessdata. Thermal previewread/print/reprintseparate.

Responsive1440sidebar768drawer390stack;dialogfocus/inert/Escape existing. Labelassetsbrandofficial notAsana.logo. UItextlocalized;rolepermissionsread dependencies upfront. Empty,noaccess,filteredzero,noeligibleworker,errorandsuccessstates required.
