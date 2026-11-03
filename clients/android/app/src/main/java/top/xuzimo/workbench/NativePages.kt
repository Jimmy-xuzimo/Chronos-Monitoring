package top.xuzimo.workbench

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.*
import org.json.JSONObject

@Composable fun PulseRow(node:JSONObject,source:JSONObject?,history:JSONObject?,open:()->Unit){
    val s=LocalGlass.current;val online=node.s("status")=="online";val data=source?.obj("data")?:JSONObject()
    BoxWithConstraints(Modifier.fillMaxWidth().clickable(onClick=open).padding(vertical=10.dp)){
        val narrow=maxWidth<300.dp||LocalDensity.current.fontScale>1.3f
        Column(verticalArrangement=Arrangement.spacedBy(7.dp)){
            Row(verticalAlignment=Alignment.CenterVertically){Icon(nodeIcon(node),null,Modifier.size(18.dp),tint=s.accent);Text(nodeTitle(node),Modifier.weight(1f).padding(start=8.dp),fontWeight=FontWeight.SemiBold,fontSize=13.sp);Text(if(online)"在线"else"离线",fontSize=11.sp,color=if(online)Green else Orange);Icon(Icons.Outlined.ChevronRight,null,Modifier.size(16.dp),tint=s.muted)}
            Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(10.dp)){
                Row(Modifier.weight(1f),horizontalArrangement=Arrangement.SpaceBetween){listOf("CPU" to percent(node,"cpu"),"内存" to percent(node,"mem"),"磁盘" to percent(node,"disk")).forEach{(name,value)->Column{Caption(name);Text(value,fontSize=if(narrow)15.sp else 19.sp,fontWeight=FontWeight.Medium)}}}
                if(!narrow)Box(Modifier.width(72.dp).height(36.dp)){Trend(history?.rows("points")?:emptyList(),"cpu",Blue,Modifier.fillMaxSize(),true);Trend(history?.rows("points")?:emptyList(),"mem",Cyan,Modifier.fillMaxSize(),true)}
            }
            Caption(if(online)"↓ ${bytes(data.obj("net").optDouble("rx",node.optDouble("rx",0.0)))}/s · ↑ ${bytes(data.obj("net").optDouble("tx",node.optDouble("tx",0.0)))}/s · 24h趋势"else"上次采样 · "+friendlyTime(node.optDouble("updated",0.0)))
        }
    }
}

@Composable fun EntryTile(entry:JSONObject,modifier:Modifier=Modifier,open:()->Unit){
    Column(modifier.clickable(onClick=open).padding(vertical=10.dp,horizontal=3.dp),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.Center){EntryMark(entry,27.dp);Text(entry.s("name"),Modifier.padding(top=6.dp),fontSize=12.sp,lineHeight=18.sp,maxLines=2,overflow=TextOverflow.Ellipsis,textAlign=androidx.compose.ui.text.style.TextAlign.Center)}
}
@Composable fun HomeBookmarks(model:WorkspaceModel,all:()->Unit){
    val entries=model.overview.rows("entries");val pinned=entries.filter{it.optBoolean("pinned")};val shown=(pinned.ifEmpty{entries}).take(12);val context=LocalContext.current
    HomeHeading("常用入口","全部 ${entries.size}",all)
    GlassCard(inset=10.dp){BoxWithConstraints{
        val columns=if(maxWidth>=700.dp)6 else if(maxWidth>=450.dp)4 else 3
        Column(verticalArrangement=Arrangement.spacedBy(4.dp)){shown.chunked(columns).forEach{row->Row(horizontalArrangement=Arrangement.spacedBy(4.dp)){row.forEach{entry->EntryTile(entry,Modifier.weight(1f)){openUrl(context,entry.s("url"))}};repeat(columns-row.size){Spacer(Modifier.weight(1f))}}}}
    };if(shown.isEmpty())Empty("尚未添加入口")}
}

@Composable fun EntriesPage(model:WorkspaceModel){
    var query by rememberSaveable{mutableStateOf("")};var group by rememberSaveable{mutableStateOf("全部")};var editing by rememberSaveable{mutableStateOf(false)};var detail by remember{mutableStateOf<JSONObject?>(null)}
    if(editing){Column(Modifier.fillMaxSize()){TextButton({editing=false},Modifier.padding(start=12.dp)){Icon(Icons.Outlined.ChevronLeft,null);Text("完成整理")};Box(Modifier.weight(1f)){EntriesEditor(model)}};return}
    val entries=model.overview.rows("entries");val groups=listOf("全部","收藏")+entries.map{it.s("group","其他")}.distinct();val context=LocalContext.current
    val shown=entries.filter{(group=="全部"||group=="收藏"&&it.optBoolean("pinned")||it.s("group")==group)&&(it.s("name")+it.s("group")).contains(query,true)}.sortedBy{!it.optBoolean("pinned")}
    BoxWithConstraints(Modifier.fillMaxSize()){
        val cols=if(maxWidth>=1000.dp)8 else if(maxWidth>=650.dp)6 else if(maxWidth>=450.dp)4 else if(LocalDensity.current.fontScale>1.6f)2 else 3
        LazyVerticalGrid(GridCells.Fixed(cols),Modifier.fillMaxSize().testTag("entries-grid"),contentPadding=PaddingValues(16.dp),horizontalArrangement=Arrangement.spacedBy(8.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            item(span={GridItemSpan(maxLineSpan)}){Column{Text("常用入口",fontSize=27.sp,fontWeight=FontWeight.SemiBold);Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)){Box(Modifier.weight(1f)){Field("搜索名称或分类",query,{query=it})};OutlinedButton({editing=true},contentPadding=PaddingValues(horizontal=12.dp)){Text("整理")}};Chips(groups,group,{group=it});Caption("${shown.size} 个入口 · 收藏优先",Modifier.padding(vertical=8.dp))}}
            items(shown,key={it.s("id")}){entry->GlassCard(inset=6.dp,radius=20.dp){EntryTile(entry,Modifier.fillMaxWidth().heightIn(min=88.dp)){detail=entry}}}
            if(shown.isEmpty())item(span={GridItemSpan(maxLineSpan)}){Empty("没有匹配的入口")}
        }
    }
    detail?.let{entry->Sheet(entry.s("name"),{detail=null}){EntryMark(entry,40.dp);Caption(entry.s("group"));Text(entry.s("url"),fontSize=13.sp);Button({openUrl(context,entry.s("url"));detail=null},Modifier.fillMaxWidth()){Text("打开入口")};OutlinedButton({model.editList("entries"){rows->rows.map{if(it.s("id")==entry.s("id"))JSONObject(it.toString()).put("pinned",!entry.optBoolean("pinned"))else it}};detail=null},Modifier.fillMaxWidth(),enabled=!model.busy){Text(if(entry.optBoolean("pinned"))"取消收藏"else"加入收藏")};TextButton({val share=android.content.Intent(android.content.Intent.ACTION_SEND).apply{type="text/plain";putExtra(android.content.Intent.EXTRA_TEXT,entry.s("name")+"\n"+entry.s("url"))};context.startActivity(android.content.Intent.createChooser(share,"分享入口"))}){Text("分享链接")}}}
}
