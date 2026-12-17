import { registerLoader } from '@servicenow/aiux-client';
import { AIUXRecordListPage as __ext_AIUXRecordListPage__ } from '/aiux/assets/core/list.js';
import{sp as e,getSystemProperty as t,aiuxFetch as i,AIUXElement as s}from"/aiux/assets/core/core.js";import{css as a,html as r}from"lit";import{customElement as o}from"lit/decorators.js";import{i18n as l}from"@servicenow/aiux-services";import{ListDataManager as d}from"/aiux/assets/core/list.js";import{getGlobalRouter as h,navigate as n}from"@servicenow/aiux-client";let u="sysparm_query",w="sysparm_view",c="sysparm_fixed_query",p="sysparm_filter_pinned",g="sysparm_show_stream",y="sysparm_group_sort",_="sysparm_show_split_view",S="sysparm_highlighted_sys_id",v="sysparm_tiny",x="sysparm_userpref.",f="/api/now/tinyurl";function m(e){return"COUNT"===e||"COUNTDESC"===e?e:""}async function b(e){let t=await i(`${f}/${encodeURIComponent(e)}`);if(!t.ok)throw Error(`resolveTinyUrl failed: ${t.status}`);let s=await t.json();return s?.result??{}}async function $(e){let t=await i(f,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:e})});if(!t.ok)throw Error(`createTinyUrl failed: ${t.status}`);let s=await t.json();return s?.result??e}async function O(e){let t={groupSort:m(e[y])};if(e[u]&&(t.query=e[u]),e[w]&&(t.view=e[w]),e[c]&&(t.fixedQuery=e[c]),"true"===e[p]&&(t.filterPinned=!0),"true"===e[g]&&(t.showActivityPanelOnLoad=!0),"true"===e[_]&&(t.showSplitViewOnLoad=!0),e[S]&&(t.highlightedSysId=e[S]),e[v]){let i=await b(e[v]).catch(()=>({}));i[u]&&(t.query=i[u]),i[w]&&(t.view=i[w]),i[c]&&(t.fixedQuery=i[c]),"true"===i[p]&&(t.filterPinned=!0),"true"===i[g]&&(t.showActivityPanelOnLoad=!0),"true"===i[_]&&(t.showSplitViewOnLoad=!0),i[S]&&(t.highlightedSysId=i[S]);let s=m(i[y]);s&&(t.groupSort=s)}return t}async function L(i){let s=e.asNumber(t("glide.tiny_url_min_length"),1024),a=h()?.currentPath??globalThis.location.pathname,r=new URLSearchParams;r.set(w,i.view??""),r.set(u,i.query??""),r.set(c,i.fixedQuery??""),void 0!==i.showActivityPanelOnLoad&&r.set(g,String(i.showActivityPanelOnLoad)),void 0!==i.showFiltersOnLoad&&r.set(p,String(i.showFiltersOnLoad)),i.groupSort&&r.set(y,i.groupSort),i.showSplitViewOnLoad&&(r.set(_,"true"),i.highlightedSysId&&r.set(S,i.highlightedSysId)),i.table&&void 0!==i.view&&(r.set(`${x}${i.table}_list.view`,i.view),r.set(`${x}${i.table}.view`,i.view));let o=r.toString(),l=o?`${a}?${o}`:a;l.length>=s?n(await $(l).catch(()=>l),{shallow:!0,replace:!0}):n(a,{shallow:!0,replace:!0,query:Object.fromEntries(r)})}class I extends s{static{this.styles=a`
    :host {
      display: contents;
    }
  `}static async loader(e){let{query:t="active=true",view:i,groupSort:s,filterPinned:a,showActivityPanelOnLoad:r,showSplitViewOnLoad:o,highlightedSysId:l}=await O(e.query??{});return{data:await d.fetch({table:"incident",query:t,view:i}).catch(()=>null),query:t,view:i,groupSort:s,filterPinned:a,showActivityPanelOnLoad:r,showSplitViewOnLoad:o,highlightedSysId:l}}render(){let{data:e,query:t,view:i,groupSort:s,filterPinned:a,showActivityPanelOnLoad:o,showSplitViewOnLoad:d,highlightedSysId:h}=this.loaderData||{};return r`
      <div class="mx-auto flex max-w-7xl flex-col gap-6 p-4 lg:p-8">
        <div class="flex flex-col gap-2">
          <div class="aiux-badge aiux-badge-primary aiux-badge-outline">
            ${l.getMessage("Example page")}
          </div>
          <h2 class="text-3xl font-bold tracking-tight">
            ${l.getMessage("Incidents")}
          </h2>
          <p class="max-w-3xl">
            ${l.getMessage("This page uses aiux-list-connected to render a ServiceNow incident list, with filter/view/sort state synced to the URL (and shortened to a tiny URL once it gets long).")}
          </p>
        </div>
        <section class="aiux-card border border-base-300 bg-base-100 shadow-sm">
          <div class="aiux-card-body p-6">
            <aiux-list-connected
              table="incident"
              .query=${t||"active=true"}
              .view=${this._view??i??""}
              .groupSort=${s||""}
              .data=${e}
              .filterOptions=${{showFiltersOnLoad:a}}
              .listOptions=${{heading:l.getMessage("Active incidents"),selectionEnabled:!1,selectAllEnabled:!1,showRefreshButton:!0,showZingSearch:!0,showConditionBuilderButton:!0,showEditColumnsButton:!0,showCopyURLButton:!1,showCount:!0,showReadableFixedQuery:!0,showActivityPanelOnLoad:o,showSplitViewOnLoad:d,highlightedSysId:h}}
              @aiux-list-connected:query-updated=${this._handleQueryUpdated}
              @aiux-list-connected:group-sort-updated=${this._handleGroupSortUpdated}
              @aiux-list-connected:split-view-changed=${this._handleSplitViewChanged}
              @aiux-list-connected:view-updated=${this._handleViewUpdated}
            ></aiux-list-connected>
          </div>
        </section>
      </div>
    `}constructor(...e){super(...e),this._urlQuery=null,this._view=null,this._groupSort=null,this._showSplitView=!1,this._handleQueryUpdated=async e=>{let{view:t,groupSort:i}=this.loaderData||{},{query:s}=e.detail;this._urlQuery=s;let a=s?.toUpperCase().includes("GROUPBY");a||(this._groupSort=""),await L({query:s,groupSort:a?this._groupSort??i??"":void 0,view:this._view??t??"",fixedQuery:"",showSplitViewOnLoad:this._showSplitView,highlightedSysId:this._highlightedSysId})},this._handleGroupSortUpdated=async e=>{let{view:t,query:i}=this.loaderData||{};this._groupSort=e.detail.groupSort,await L({groupSort:e.detail.groupSort,query:this._urlQuery??i??"",view:this._view??t??"",fixedQuery:"",showSplitViewOnLoad:this._showSplitView,highlightedSysId:this._highlightedSysId})},this._handleSplitViewChanged=async e=>{let{view:t,query:i,groupSort:s}=this.loaderData||{};this._showSplitView=e.detail.show,this._highlightedSysId=e.detail.highlightedSysId??void 0,await L({query:this._urlQuery??i??"",groupSort:this._groupSort??s??"",view:this._view??t??"",fixedQuery:"",showSplitViewOnLoad:this._showSplitView,highlightedSysId:this._highlightedSysId})},this._handleViewUpdated=async e=>{let{query:t,groupSort:i}=this.loaderData||{};this._view=e.detail.view,await L({query:this._urlQuery??t??"",groupSort:this._groupSort??i??"",view:this._view,fixedQuery:"",showSplitViewOnLoad:this._showSplitView,highlightedSysId:this._highlightedSysId,table:e.detail.table})}}}o("x-dei-lux-hello-lux-hello-incidents-page")(I);export{I as default};
//# sourceMappingURL=page-DCYe3dRI.js.map

if (typeof window !== 'undefined') {
  registerLoader('x-dei-lux-hello-lux-hello-incidents-page', I.loader.bind(I), 'x-dei-lux-hello-lux-hello-incidents-page', false);
  registerLoader('aiux-list-page', __ext_AIUXRecordListPage__.loader.bind(__ext_AIUXRecordListPage__), 'aiux-list-page', false);
}
