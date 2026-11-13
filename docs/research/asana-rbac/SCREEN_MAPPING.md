# Reference mapping and extraction boundary

Mobbin provides raster screen captures and journey previews, not the original Asana/Okta/7shifts source. Download full resolution image_url to dedicated folder. Preserve canonical Mobbin links. Reconstruct DOM/components and extract computed CSS from implemented local surfaces for audit; don't present sampled screenshot values as source getComputedStyle.

| Surface | Reference | Observed pattern | LaundryMoe adaptation |
|---|---|---|---|
| Board/shell | https://mobbin.com/screens/0a9f2bf5-409a-4af8-9493-531dd6868124 | dark sidebar,project header,underlined views,status columns,white metadata cards | explicit next-step controls,redbrand,order/service cards |
| Empty board | https://mobbin.com/screens/32c6fe71-a422-4fa1-94cd-55a25c6c8b4a | named columns with counts,empty inline affordance | no fake manual projecttask creation |
| Filter | https://mobbin.com/screens/bfa6e37a-38e5-4e38-8f75-10e324783805 | quickfilters above typed conditions,clear,active count | mine/attention/status/service/staff/date |
| Search | https://mobbin.com/screens/bacdee3b-07e1-4353-8bf5-96e56fb78265 | task fields and reset/search | scoped code/customer/container lookup |
| Detail | https://mobbin.com/screens/92d6d454-08dc-4927-8b9c-5199533f04b3 | list stays visible,right details+activity | permission sections,physical custody,print |
| Users | https://mobbin.com/screens/1ba0db76-fcab-4024-9adf-0f4f1809b02d | search,status/role filters,identity table | branchchips,multiple grants,active status |
| User filters | https://mobbin.com/screens/cb568c62-f992-4825-a2f4-fe650d13949f | location/department/role/status filters | branch/role/status |
| Assignment | https://mobbin.com/screens/90833d31-183a-4359-8bcf-b0cc23221b68 | Locations/Departments/Roles on staffdetail | explicit role-branch grantrows |
| Grant rows | https://mobbin.com/screens/840636b7-6313-454d-acb0-0fa25a15b1a7 | role+resourceset row,addassignment,preview | role+branch,multirow,accesspreview |
| Role editor | https://mobbin.com/screens/eef32c11-226a-493d-805b-21ba3a490777 | role info,expand groups,checkboxes,stickyactions | 31modules,permissiondependencies |

Reference interaction evidence is visible state in screenshots, not live app timing/responsive behavior. LaundryMoe chosen tokens: darksidebar#2e2e30,canvas#fff,muted#f9f8f8,border#edeae9,text#1e1f21,red#e60023,Inter. Minimum44px action. Desktop sidebar240px/detail620px/columns284px;tablet<=900drawer;mobile<=640stack+horizontalboard. Timings chosen140mshover/240msdrawer with reducedmotion support.
