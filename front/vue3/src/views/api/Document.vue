<template>
  <div class="document">
    <div style="width: 100%">
      <div class="knife4j-operation-heading">
        <h4 class="knife4j-operation-title">
          <span v-if="api.deprecated" class="knife4j-menu-api-deprecated">
            {{ api.summary }}
          </span>
          <span v-else>
            {{ api.summary }}
          </span>
        </h4>
        <div class="knife4j-operation-actions">
          <!-- 复制接口 -->
          <span :id="'btnCopyMethod' + api.id" class="knife4j-api-copy-address" v-html="$t('doc.copyMethod')"></span>
          <!-- 复制文档 -->
          <span :id="'btnCopyMarkdown' + api.id" class="knife4j-api-copy-address" v-html="$t('doc.copy')"></span>
          <!-- 复制地址 -->
          <span :id="'btnCopyAddress' + api.id" class="knife4j-api-copy-address" v-html="$t('doc.copyHash')"></span>
        </div>
      </div>
      <div class="knife4j-endpoint-bar">
        <div class="knife4j-endpoint-main">
          <http-method-badge :method="api.methodType" />
          <span v-if="api.securityFlag" class="knife4j-endpoint-lock" title="Authorized">
            <UnlockOutlined />
          </span>
          <span class="knife4j-endpoint-path">{{ api.showUrl }}</span>
        </div>
        <div class="knife4j-endpoint-meta">
          <span><span v-html="$t('doc.produces')"></span>: <code>{{ contentType }}</code></span>
          <span><span v-html="$t('doc.consumes')"></span>: <code>{{ Array.isArray(api.produces) ? api.produces.join(', ') : api.produces }}</code></span>
        </div>
      </div>
    </div>
    <!-- <a-divider class="divider" /> -->
    <div v-if="api.author">
        <!-- 开发者 -->
      <div class="api-title" v-html="$t('doc.author')"></div>
      <div v-if="api.author" v-html="api.author" class="api-body-desc"></div>
    </div>
    <!--接口描述-->
    <div v-if="api.description">
      <div class="api-title" v-html="$t('doc.des')"></div>
      <div v-if="api.description" v-html="api.description" class="api-body-desc"></div>
    </div>
    <!--请求示例-->
    <div v-if="api.requestValue">
      <div class="api-title" v-html="$t('doc.requestExample')"></div>
      <div class="knife4j-editor-frame">
        <editor-show :value="api.requestValue" :xmlMode="api.xmlRequest"></editor-show>
      </div>
    </div>
    <!-- 请求参数（无参数时隐藏空表格） -->
    <div v-if="reqParameters && reqParameters.length > 0">
      <div class="api-title" v-html="$t('doc.params')"></div>
      <a-table bordered :defaultExpandAllRows="expanRows" :columns="columns" :dataSource="reqParameters" rowKey="id" size="small"
        :pagination="page">
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'description'">
            <span v-html="record.description"></span>
            <span v-if="record.example">,<span v-html="$t('doc.example')"></span>({{ record.example }})</span>
          </template>
          <template v-else-if="column.dataIndex === 'in'">
            <span :class="'knife4j-request-' + record.in">{{ record.in }}</span>
          </template>
          <template v-else-if="column.dataIndex === 'require'">
            <span v-if="record.require" style="color:#dc2626;font-weight:600">{{ record.require.toLocaleString() }}</span>
            <span v-else style="color:#64748b">{{ record.require.toLocaleString() }}</span>
          </template>
          <template v-else-if="column.dataIndex === 'type'">
            <data-type :text="record.type" :record="record"></data-type>
          </template>
        </template>
      </a-table>
    </div>
    <div v-if="responseCodeDisplayStatus">
        <!-- 响应状态 -->
      <div class="api-title" v-html="$t('doc.response')"></div>
      <a-table :defaultExpandAllRows="expanRows" :columns="responseStatuscolumns" :dataSource="api.responseCodes"
        rowKey="code" size="small" :pagination="page">
        <template #bodyCell="{ column, text, record }">
          <template v-if="column.dataIndex === 'description'">
            <div v-html="text"></div>
          </template>
          <template v-else-if="column.dataIndex === 'schema'">
            <span v-if="text != null" v-html="text"></span>
            <span v-else-if="record.schemaTitle != null" v-html="record.schemaTitle"></span>
          </template>
        </template>
      </a-table>
    </div>
    <!--响应参数需要判断是否存在多个code-schema的情况-->
    <div v-if="api.multipartResponseSchema">
        <a-tabs @change="multipartTabCodeChanges">
          <a-tab-pane v-for="resp in multipCodeDatas" :key="resp.code" :tab="resp.code">
          <!--判断响应头-->
          <div v-if="resp.responseHeaderParameters">
              <!-- 响应Header -->
            <div class="api-title" v-html="$t('doc.responseHeaderParams')"></div>
            <a-table :defaultExpandAllRows="expanRows" :columns="responseHeaderColumns"
              :dataSource="resp.responseHeaderParameters" rowKey="id" size="small" :pagination="page">
            </a-table>
          </div>
          <!--响应参数-->
          <!-- 响应参数 -->
          <div class="api-title" v-html="$t('doc.responseParams')"></div>
          <a-table :defaultExpandAllRows="expanRows" :columns="responseParametersColumns" :dataSource="resp.data"
            rowKey="id" size="small" :pagination="page">
            <template #bodyCell="{ column, text }">
              <template v-if="column.dataIndex === 'description'">
                <span v-html="text"></span>
              </template>
            </template>
          </a-table>
            <!-- 响应示例 -->
          <div class="api-title" v-html="$t('doc.responseExample')"></div>
          <a-row :id="'knife4jDocumentShowEditor' + api.id + resp.code" class="knife4j-editor-frame" style="display: block">
            <editor-show @showDescription="showResponseEditFieldDescription" :value="
              resp.responseBasicType ? resp.responseText : resp.responseValue
            "></editor-show>
          </a-row>

          <!-- <editor :value="resp.responseBasicType ? resp.responseText : resp.responseValue" @init="multiResponseSampleEditorInit" lang="json" theme="eclipse" width="100%" :height="editorMultiHeight"></editor> -->
        </a-tab-pane>
      </a-tabs>
    </div>
    <div v-else>
      <!--判断响应头-->
      <div v-if="api.responseHeaderParameters">
          <!-- 响应Header -->
        <div class="api-title" v-html="$t('doc.responseHeaderParams')"></div>
        <a-table :defaultExpandAllRows="expanRows" :columns="responseHeaderColumns"
          :dataSource="api.responseHeaderParameters" rowKey="id" size="small" :pagination="page">
        </a-table>
      </div>
      <!--响应参数-->
        <!--  响应参数 -->
      <div class="api-title" v-html="$t('doc.responseParams')"></div>
       <a-table :defaultExpandAllRows="expanRows" :columns="responseParametersColumns" :dataSource="multipData.data"
         rowKey="id" size="small" :pagination="page">
         <template #bodyCell="{ column, text }">
           <template v-if="column.dataIndex === 'description'">
             <span v-html="text"></span>
           </template>
         </template>
       </a-table>
       <div class="api-title" v-html="$t('doc.responseExample')">
       </div>
       <a-row :id="'knife4jDocumentShowEditor' + api.id" class="knife4j-editor-frame" style="display: block">
         <editor-show @showDescription="showResponseEditFieldDescription" :value="
           multipData.responseBasicType
             ? multipData.responseText
             : multipData.responseValue
         "></editor-show>

       </a-row>
     </div>
   </div>
 </template>
 <script>
 import KUtils from "@/core/utils";
 import Constants from "@/store/constants";
 import markdownSingleText from "@/components/officeDocument/markdownSingleTransform";
 import markdownSingleTextUs from "@/components/officeDocument/markdownSingleTransformUS";
 /* import DataType from "./DataType";
 import EditorShow from "./EditorShow"; */
 import ClipboardJS from "clipboard";
 import uniqueId from "lodash/uniqueId";
 import isObject from 'lodash/isObject'
 import has from 'lodash/has'
 import keys from 'lodash/keys'
 import cloneDeep from 'lodash/cloneDeep'
 import { VAceEditor } from 'vue3-ace-editor'
 import { computed, defineAsyncComponent } from 'vue'
 import { useGlobalsStore } from '@/store/modules/global.js'
 import { useknife4jModels } from '@/store/knife4jModels.js'
 import { useI18n } from 'vue-i18n'
 import { message } from 'ant-design-vue'
 import { UnlockOutlined } from '@ant-design/icons-vue'
 import HttpMethodBadge from '@/components/common/HttpMethodBadge.vue'

 export default {
   name: "Document",
   components: {
     editor: VAceEditor,
     UnlockOutlined,
     HttpMethodBadge,
     "DataType": defineAsyncComponent(() => import('./DataType.vue')),
     "EditorShow": defineAsyncComponent(() => import('./EditorShow.vue'))
   },
   props: {
     api: {
       type: Object,
       required: true
     },
     swaggerInstance: {
       type: Object,
       required: true
     }
   },
   setup() {
     const globalsStore = useGlobalsStore()
     const language = computed(() => {
       return globalsStore.language;
     })
     const swagger = computed(() => {
       return globalsStore.swagger;
     })
     const responseCodeDisplayStatus = computed(() => {
       return globalsStore.enableResponseCode;
     })

     const knife4jModels = useknife4jModels()
     const { messages } = useI18n()
     return {
       language,
       swagger,
       responseCodeDisplayStatus,
       knife4jModels,
       messages
     }
   },
   data() {
     return {
       content: "<span>Hello</span>",
       contentType: "*/*",//  请求数据类型
       columns: [],
       responseHeaderColumns: [],
       responseStatuscolumns: [],
       responseParametersColumns: [],
       expanRows: true,
       // 接收一个响应信息对象,遍历得到树形结构的值
       multipCode: false,
       multipCodeDatas: [],
       multipData: {},
       page: false,
       reqParameters: []
     };
   },
   created() {
     var that = this;
     // console.log("Document")
     // console.log(this.api);
     var key = Constants.globalTreeTableModelParams + this.swaggerInstance.id;
     var treeTableModel = this.swaggerInstance.swaggerTreeTableModels;
     this.knife4jModels.setValue(key, treeTableModel);
     this.initI18n();
     this.initRequestParams();
     this.initResponseCodeParams();
     setTimeout(() => {
       that.copyApiAddress();
       that.copyApiMarkdown();
       that.copyApiUrl();
       // console.log("status", this.responseCodeDisplayStatus)
     }, 1500);
   },
   watch: {
     language: function (val, oldval) {
       this.initI18n();
     }
   },
   methods: {
     getCurrentI18nInstance() {
       return this.messages[this.language];
     },
     initI18n() {
       // 根据i18n初始化部分参数
       var inst = this.getCurrentI18nInstance();
       this.columns = inst.table.documentRequestColumns;
       this.responseStatuscolumns = inst.table.documentResponseStatusColumns;
       this.responseHeaderColumns = inst.table.documentResponseHeaderColumns;
       this.responseParametersColumns = inst.table.documentResponseColumns;
     },
     copyApiUrl() {
       var that = this;
       var btnId = "btnCopyMethod" + this.api.id;
       var copyMethodText = this.api.showUrl;
       var clipboard = new ClipboardJS("#" + btnId, {
         text() {
           return copyMethodText;
         }
       });

       clipboard.on("success", () => {
         var inst = that.getCurrentI18nInstance();
         // "复制地址成功"
         var successMessage = inst.message.copy.method.success;
         message.info(successMessage);
       })
       clipboard.on("error", function (e) {
         var inst = that.getCurrentI18nInstance();
         console.log(inst)
         // "复制地址失败"
         var failMessage = inst.message.copy.method.fail;
         message.info(failMessage);
       });
     },
     copyApiAddress() {
       var that = this;
       var btnId = "btnCopyAddress" + this.api.id;
       var clipboard = new ClipboardJS("#" + btnId, {
         text() {
           return window.location.href;
         }
       });


       clipboard.on("success", function (e) {
         var inst = that.getCurrentI18nInstance();
         // "复制地址成功"
         var successMessage = inst.message.copy.url.success;
         message.info(successMessage);
       });
       clipboard.on("error", function (e) {
         var inst = that.getCurrentI18nInstance();
         // "复制地址失败"
         var failMessage = inst.message.copy.url.fail;
         message.info(failMessage);
       });
     },
     copyApiMarkdown() {
       var that = this;
       var btnId = "btnCopyMarkdown" + this.api.id;
       var api = {
         ...that.api,
         reqParameters: that.reqParameters,
         multipCodeDatas: that.multipCodeDatas,
         multipData: that.multipData
       };
       // console.log(api);
       var clipboard = new ClipboardJS("#" + btnId, {
         text() {
           var inst = that.getCurrentI18nInstance();
           if (inst.lang === 'zh') {
             return markdownSingleText(api);
           } else if (inst.lang === 'us') {
             return markdownSingleTextUs(api);
           }
         }
       });
       clipboard.on("success", function (e) {
         var inst = that.getCurrentI18nInstance();
         // "复制文档成功"
         var successMessage = inst.message.copy.document.success;
         message.info(successMessage);
       });
       clipboard.on("error", function (e) {
         var inst = that.getCurrentI18nInstance();
         // "复制文档失败"
         var failMessage = inst.message.copy.document.fail;
         message.info(failMessage);
       });
     },
     /**
      * 递归剔除请求参数表格忽略字段
      * @param keys ['a.b.c', 'a']
      * @param childrens []
      * @param parent ''
      */
     filterChildrens(keys = [], childrens = [], parent) {
       if (keys.length === 0) return childrens;
       const that = this;
       const arrs = parent
         ? childrens.filter(child => !keys.includes(`${parent}.${child.name}`))
         : childrens.filter(child => !keys.includes(child.name));
       return arrs.map(child => {
         child.id = uniqueId("param"); //  这里顺带重置一下 id , 避免与相应参数对象服用时组件 id 相同报错
         if (child.children)
           child.children = that.filterChildrens(
             keys,
             child.children,
             child.name
           );
         return child;
       });
     },
     initRequestParams() {
       var key = Constants.globalTreeTableModelParams + this.swaggerInstance.id;
       var data = [];
       var that = this;
       var apiInfo = this.api;
       if (KUtils.strNotBlank(apiInfo.contentType)) {
         this.contentType = apiInfo.contentType;
       }
       if (apiInfo.contentType == "application/x-www-form-urlencoded;charset=UTF-8") {
         this.contentType = "application/x-www-form-urlencoded";
       }
       // console.log(apiInfo);
       // 针对数组类型的ignore写法,在这里不需要,table树里面是对象点属性
       // 忽略数组的写法 name[0]
       var tmpKeys = Object.keys(apiInfo.ignoreParameters || {});
       var ignoreParameterAllKeys = [];
       var reg = new RegExp("\\[0\\]", "gm");
       if (tmpKeys != null && tmpKeys.length > 0) {
         tmpKeys.forEach(tk => {
           ignoreParameterAllKeys.push(tk);
           if (tk.indexOf("[0]") > -1) {
             ignoreParameterAllKeys.push(tk.replace(reg, ""));
           }
         });
       }
       /*  const ignoreParameterAllKeys = Object.keys(
         apiInfo.ignoreParameters || {}
       ); */
       if (apiInfo.parameters != null && apiInfo.parameters.length > 0) {
         var dx = apiInfo.parameters.filter(function (pm) {
           if (pm.name.indexOf("[0]") > -1) {
             // 存在数组的情况
             if (ignoreParameterAllKeys.length > 0) {
               return (
                 ignoreParameterAllKeys.filter(name => !pm.name.startsWith(name))
                   .length > 0
               );
             } else {
               return true;
             }
           } else {
             return !ignoreParameterAllKeys.includes(pm.name);
           }
         });
         data = data.concat(dx);
         /*  data = data.concat(
           apiInfo.parameters
             //  过滤掉忽略参数
             .filter(
               ({ name }) =>
                 !ignoreParameterAllKeys.includes(name)
             )
         ); */
         // console.log(data);
       }
       if (
         apiInfo.refTreetableparameters != null &&
         apiInfo.refTreetableparameters.length > 0
       ) {
         apiInfo.refTreetableparameters.forEach(function (ref) {
           data = data.concat(ref.params);
         });
       }
       if (data != null) {
         data.sort(function (a, b) {
           return b.require - a.require;
         });
       }
       let reqParameters = [];
       if (data != null && data.length > 0) {
         // console("初始化请求参数----------");
         // console(data);
         data.forEach(function (param) {
           if (param.pid == "-1") {
             param.children = null;
             // 判断该参数是否存在schema参数
             if (param.schema) {
               // 判断当前缓存是否存在
               var schemaName = param.schemaValue;
               // console.log("param,", param)
               if (KUtils.checkUndefined(schemaName)) {
                 //  //console("schemaValue--checkUndefined");
                 if (that.knife4jModels.exists(key, schemaName)) {
                   // //console("存在-不用查找---" + schemaName);
                   // //console(that.$Knife4jModels.instance);
                   var model = that.knife4jModels.getByModelName(
                     key,
                     schemaName
                   );
                   model = that.swagger.analysisDefinitionRefTableModel(that.swaggerInstance.id, model);
                   // console.log("findmodel")
                   // console.log(model)
                   if (model && model.params) {
                     const childrens = model.params
                       .filter(({ name }) => {
                         //  过滤第一层忽略的参数
                         return !(
                           (
                             ignoreParameterAllKeys.includes(name) || //  处理 form 表单提交
                             ignoreParameterAllKeys.includes(name + "[0]") ||
                             ignoreParameterAllKeys.includes(
                               `${param.name}.${name}`
                             ) ||
                             ignoreParameterAllKeys.some(key =>
                               new RegExp(`^(${key}$|${key}[.[])`).test(name) || eval('/' + key + '/g').test(name)
                             )
                           ) //  处理 json 提交
                         );
                       })
                       .map(swaggerBootstrapUiParameter => {
                         const newObj = that.copyNewParameter(
                           swaggerBootstrapUiParameter
                         );
                         newObj.pid = param.id;
                         if (newObj.children) {
                           // 递归过滤更深层次忽略的属性
                           const childrens = JSON.parse(
                             JSON.stringify(newObj.children)
                           ); // 深拷贝原始集合
                           const currentIgnores = ignoreParameterAllKeys
                             .map(key => {
                               if (
                                 key.startsWith(`${param.name}.${newObj.name}.`)
                               ) {
                                 return key.replace(
                                   `${param.name}.${newObj.name}.`,
                                   ""
                                 );
                               } else if (key.startsWith(`${newObj.name}.`)) {
                                 return key.replace(`${newObj.name}.`, "");
                               }
                               return null;
                             })
                             .filter(Boolean);
                           newObj.children = that.filterChildrens(
                             currentIgnores,
                             childrens
                           );
                         }
                         return newObj;
                       });
                     param.children = childrens.length > 0 ? childrens : null;
                   }
                 }
               }
             }
             reqParameters.push(param);
           }
         });
       }
       // 此处需要递归去除include之外的parameters
       if (apiInfo.includeParameters != null) {
         var tmpIncludeKeys = Object.keys(apiInfo.includeParameters || {});
         var bodyParam = reqParameters.filter(req => req.in == "body").length;
         if (tmpIncludeKeys.length > 0 && bodyParam > 0) {
           var includeParameters = [];
           // rootkey代表的JSON的父级path,父级path必须保留
           var rootKeys = [];
           this.deepRootKeys(tmpIncludeKeys, rootKeys);
           // console.log(rootKeys)
           // console.log(tmpIncludeKeys)
           reqParameters.forEach(param => {
             // 判断是否有childrens
             if (rootKeys.includes(param.name)) {
               var copyParam = cloneDeep(param);
               copyParam.children = null;
               if (param.children != null && param.children.length > 0) {
                 copyParam.children = new Array();
                 this.deepIncludeParam(copyParam.name, copyParam, param.children, tmpIncludeKeys, rootKeys);
               }
               includeParameters.push(copyParam);
             } else {
               if (tmpIncludeKeys.includes(param.name)) {
                 var copyParam = cloneDeep(param);
                 copyParam.children = null;
                 if (param.children != null && param.children.length > 0) {
                   copyParam.children = new Array();
                   this.deepIncludeParam(copyParam.name, copyParam, param.children, tmpIncludeKeys, rootKeys);
                 }
                 includeParameters.push(copyParam);
               }
             }
           })
           that.reqParameters = includeParameters;
         } else {
           that.reqParameters = reqParameters;
         }
       } else {
         that.reqParameters = reqParameters;
       }
       // console.log("document")
       // console.log(reqParameters);
     },
     deepRootKeys(tmpIncludeKeys, rootKeys) {
       var tmpRooks = [];
       tmpIncludeKeys.forEach(key => {
         var rootKey = key.substring(0, key.lastIndexOf("."));
         if (rootKey.indexOf(".") > -1) {
           tmpRooks.push(rootKey);
         }
         if (!rootKeys.includes(rootKey)) {
           rootKeys.push(rootKey);
         }
       })
       if (tmpRooks.length > 0) {
         this.deepRootKeys(tmpRooks, rootKeys);
       }
     },
     deepIncludeParam(parentName, deepParams, children, tmpIncludeKeys, rootKeys) {
       if (children != null && children.length > 0) {
         children.forEach(childrenParam => {
           var jsonPath = parentName + "." + childrenParam.name;
           // 判断root
           if (rootKeys.includes(jsonPath)) {
             var copyParam = cloneDeep(childrenParam);
             // 初始化children需要判断当前的param.name是否在includes中
             copyParam.children = null;
             deepParams.children.push(copyParam)
             if (KUtils.arrNotEmpty(childrenParam.children)) {
               copyParam.children = new Array();
               this.deepIncludeParam(jsonPath, copyParam, childrenParam.children, tmpIncludeKeys, rootKeys);
             }
           } else {
             if (tmpIncludeKeys.includes(jsonPath)) {
               deepParams.children.push(childrenParam)
             }
           }
         })
       }
     },
     copyNewParameter(source) {
       const renewId = arrs => {
         if (!arrs) {
           return null;
         }
         return arrs.map(row => {
           row.id = uniqueId("param");
           renewId(row.children);
         });
       };
       //  拷贝原始对象
       const target = Object.assign({}, source);
       //  这里需要重新生成新的 id, 否则对象被重复引用时参数 id 是相同的,造成组件出现重复 key 引起页面报错
       target.id = uniqueId("param");
       renewId(target.children);

       return target;
     },
     deepTreeTableSchemaModel(param, treeTableModel, rootParam) {
       var that = this;
       ////console(model.name)
       if (KUtils.checkUndefined(param.schemaValue)) {
         var schema = treeTableModel[param.schemaValue];
         if (KUtils.checkUndefined(schema)) {
           rootParam.parentTypes.push(param.schemaValue);
           if (KUtils.arrNotEmpty(schema.params)) {
             schema.params.forEach(function (nmd) {
               // childrenparam需要深拷贝一个对象
               var childrenParam = {
                 childrenTypes: nmd.childrenTypes,
                 def: nmd.def,
                 description: nmd.description,
                 enum: nmd.enum,
                 example: nmd.example,
                 id: nmd.id,
                 ignoreFilterName: nmd.ignoreFilterName,
                 in: nmd.in,
                 level: nmd.level,
                 name: nmd.name,
                 parentTypes: nmd.parentTypes,
                 pid: nmd.pid,
                 readOnly: nmd.readOnly,
                 require: nmd.require,
                 schema: nmd.schema,
                 schemaValue: nmd.schemaValue,
                 show: nmd.show,
                 txtValue: nmd.txtValue,
                 type: nmd.type,
                 validateInstance: nmd.validateInstance,
                 validateStatus: nmd.validateStatus,
                 value: nmd.value
               };
               childrenParam.pid = param.id;
               param.children.push(childrenParam);
               if (childrenParam.schema) {
                 // 存在schema,判断是否出现过
                 if (
                   rootParam.parentTypes.indexOf(childrenParam.schemaValue) == -1
                 ) {
                   childrenParam.children = [];
                   that.deepTreeTableSchemaModel(
                     childrenParam,
                     treeTableModel,
                     rootParam
                   );
                   if (childrenParam.children.length == 0) {
                     childrenParam.children = null;
                   }
                 }
               }
             });
           }
         }
       }
     },
     findModelChildren(md, modelData) {
       var that = this;
       if (modelData != null && modelData != undefined && modelData.length > 0) {
         modelData.forEach(function (nmd) {
           if (nmd.pid == md.id) {
             nmd.children = [];
             that.findModelChildren(nmd, modelData);
             // 查找后如果没有,则将children置空
             if (nmd.children.length == 0) {
               nmd.children = null;
             }
             md.children.push(nmd);
           }
         });
       }
     },
     initResponseCodeParams() {
       // 遍历响应参数
       var that = this;
       var key = Constants.globalTreeTableModelParams + this.swaggerInstance.id;
       // 添加自定义属性
       that.multipCode = this.api.multipartResponseSchema;
       that.multipCodeDatas = [];
       // 这里不
       that.multipData = {};
       let rcodes = this.api.responseCodes;
       // console.log("rcodes")
       // console.log(rcodes)
       if (rcodes != null && rcodes != undefined) {
         rcodes.forEach(function (rc, i) {
           // 遍历
           if (rc.schema != undefined && rc.schema != null) {
             var respdata = [];
             if (
               rc.responseParameters != null &&
               rc.responseParameters.length > 0
             ) {
               respdata = respdata.concat(rc.responseParameters);
             }
             if (
               rc.responseTreetableRefParameters != null &&
               rc.responseTreetableRefParameters.length > 0
             ) {
               rc.responseTreetableRefParameters.forEach(function (ref) {
                 respdata = respdata.concat(ref.params);
               });
             }
             let nrecodedatas = [];
             // 遍历得到新的符合antd的树形结构
             if (respdata != null && respdata.length > 0) {
               respdata.forEach(function (param) {
                 if (param.pid == "-1") {
                   param.children = [];
                   // 判断该参数是否存在schema参数
                   if (param.schema) {
                     // 判断当前缓存是否存在
                     var schemaName = param.schemaValue;
                     //  console.log("schemaName:"+schemaName)
                     if (KUtils.checkUndefined(schemaName)) {
                       //  //console("schemaValue--checkUndefined");
                       if (that.knife4jModels.exists(key, schemaName)) {
                         // //console("存在-不用查找---" + schemaName);
                         // //console(that.$Knife4jModels.instance);
                         var model = that.knife4jModels.getByModelName(
                           key,
                           schemaName
                         );
                         model = that.swagger.analysisDefinitionRefTableModel(that.swaggerInstance.id, model);
                         if (!KUtils.strNotBlank(param.description)) {
                           // 如果参数已经有description，那么就不赋值，否则，取model的description
                           if (model && KUtils.strNotBlank(model.description)) {
                             param.description = model.description;
                           }
                         }
                         if (model && model.params) {
                           param.children = model.params.map(child => {
                             const newObj = that.copyNewParameter(child);
                             newObj.pid = param.id;
                             return newObj;
                           });
                         }
                       } else {
                         // 非ref类型，在当前自己的params再过滤一遍
                         let childrenParamArray = respdata.filter(childrenParam => childrenParam.pid == param.id);
                         if (KUtils.checkUndefined(childrenParamArray)) {
                           param.children = childrenParamArray.map(cd => {
                             const newObj = that.copyNewParameter(cd);
                             newObj.pid = param.id;
                             return newObj;
                           });
                         }
                       }
                     }
                   }

                   // that.findModelChildren(md, respdata);
                   // 查找后如果没有,则将children置空
                   if (param.children.length == 0) {
                     param.children = null;
                   }
                   nrecodedatas.push(param);
                 }
               });
             }
             var nresobj = { ...rc, data: nrecodedatas };
             if (!that.multipCode) {
               that.multipData = nresobj;
             }
             that.multipCodeDatas.push(nresobj);
           } else {
             // 非 schema 响应：仅 fallback 第一条（与 knife4j-vue 行为保持一致）
             // https://gitee.com/xiaoym/knife4j/issues/I5W145
             if (i == 0) {
               that.multipData = rc;
             }
           }
         });
         var multipKeys = Object.keys(that.multipData);
         if (KUtils.arrNotEmpty(rcodes) && !KUtils.arrNotEmpty(multipKeys)) {
           var rc = rcodes[0];
           if (KUtils.strNotBlank(rc.schemaTitle)) {
             var nresobj = { ...rc, data: [] };
             that.multipData = nresobj;
           }
         }
       }
       // console.log(that.multipData);
     },
     showResponseEditFieldDescription(p) {
       // 显示说明
       // console.log("接收emit事件,数据："+p);
       var that = this;
       if (this.api.multipartResponseSchema) {
         // 多个
         // 默认只显示第1个
         var resp = this.multipCodeDatas[0];
         var id = "knife4jDocumentShowEditor" + that.api.id + resp.code;
         // console("editorShowID:" + id);
         that.showEditorFieldAnyWay(id);
         /* this.multipCodeDatas.forEach(function(resp) {
           var id = "knife4jDocumentShowEditor" + that.api.id + resp.code;
           // console("editorShowID:" + id);
           that.showEditorFieldAnyWay(id);
         }); */
       } else {
         // 单个
         var id = "knife4jDocumentShowEditor" + this.api.id;
         this.showEditorFieldAnyWay(id);
       }
     },
     multipartTabCodeChanges(activeKey) {
       var that = this;
       setTimeout(() => {
         var id = "knife4jDocumentShowEditor" + that.api.id + activeKey;
         that.showEditorFieldAnyWay(id);
       }, 1000);
     },
     showEditorFieldAnyWay(containerId) {
       var swaggerInstance = this.swaggerInstance;
       var responseCode = this.api.getHttpSuccessCodeObject();
       var editorContainer = document.getElementById(containerId);
       var paths = [];
       // var aceJsonText = $aceJsonContent.find(".ace_text-layer");
       var aceJsonText = editorContainer.getElementsByClassName(
         "ace_text-layer"
       );
       var acePrintMarginLeft = editorContainer.querySelector(
         ".ace_print-margin"
       ).style.left;
       if (aceJsonText.length > 0) {
         var aceLineDoms = aceJsonText[0].getElementsByClassName("ace_line");
         for (var i = 0; i < aceLineDoms.length; i++) {
           var item = aceLineDoms[i];
           var $variable = item.getElementsByClassName("ace_variable");
           var key = null;
           if (KUtils.arrNotEmpty($variable)) {
             key = KUtils.toString($variable[0].innerHTML, "").replace(
               /^"(.*)"$/g,
               "$1"
             );
             // 判断是否存在
             var sfd = item.getElementsByClassName(
               "knife4j-debug-editor-field-description"
             );
             if (!KUtils.arrNotEmpty(sfd) && responseCode != null) {
               var fieldSpan = document.createElement("span");
               fieldSpan.className = "knife4j-debug-editor-field-description";
               fieldSpan.innerHTML = responseCode.responseDescriptionFind(
                 paths,
                 key,
                 swaggerInstance
               );
               fieldSpan.style.left = acePrintMarginLeft;
               item.appendChild(fieldSpan);
             }
           }
           var itemParen = item.getElementsByClassName("ace_paren");
           if (KUtils.arrNotEmpty(itemParen)) {
             // 如果元素大于0,拼装多个
             var parentArrs = [];
             for (var e = 0; e < itemParen.length; e++) {
               parentArrs.push(itemParen[e].innerHTML);
             }
             // var parentText = itemParen[0].innerHTML;
             var parentText = parentArrs.join("");
             switch (parentText) {
               case "[":
               case "{":
                 paths.push(key ? key : 0);
                 break;
               case "}":
               case "]":
                 paths.pop();
                 break;
             }
           }
         }
       }
     }
   }
 };
 </script>
 <style lang="less" scoped>
 .api-tab {
   margin-top: 15px;

   .ant-tag {
     height: 32px;
     line-height: 32px;
   }
 }

 .api-basic {
   padding: 11px;
 }

 .api-basic-title {
   font-size: 14px;
   font-weight: 700;
 }

 .api-basic-body {
   font-size: 14px;
   font-family: -webkit-body;
 }

 .api-description {
   border-left: 4px solid #ddd;
   line-height: 30px;
 }

 .api-body-desc {
   padding: 10px 14px;
   min-height: 34px;
   box-sizing: border-box;
   font-size: 13px;
   line-height: 1.65;
   color: var(--k4j-text-secondary, #475569);
   background: var(--k4j-bg-subtle, #f8fafc);
   border: 1px solid var(--k4j-border, #e2e8f0);
   border-radius: 8px;
 }

 .ant-card-body {
   padding: 5px;
 }

 .api-title {
   display: flex;
   align-items: center;
   gap: 8px;
   margin-top: 16px;
   margin-bottom: 8px;
   font-size: 14px;
   font-weight: 600;
   color: var(--k4j-text-primary, #0f172a);
   height: 22px;
   line-height: 22px;

   &::before {
     content: '';
     display: inline-block;
     width: 3px;
     height: 14px;
     background: var(--k4j-accent, #2563eb);
     border-radius: 999px;
     flex: 0 0 auto;
   }
 }

 .content-line {
   height: 25px;
   line-height: 25px;
 }

 .content-line-count {
   height: 35px;
   line-height: 35px;
 }

 .divider {
   margin: 4px 0;
 }

 </style>
