package top.xuzimo.workbench

import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import org.json.JSONObject

fun nodeIcon(node:JSONObject)=when{node.s("kind")=="nas"||node.s("id").contains("nas",true)->Icons.Outlined.Storage;node.s("id")=="server"||node.s("kind")=="server"->Icons.Outlined.Dns;else->Icons.Outlined.Laptop}
fun nodeTitle(node:JSONObject)=when{node.s("kind")=="nas"||node.s("id").contains("nas",true)->"NAS";node.s("id")=="server"||node.s("kind")=="server"->"云服务器";else->"本地电脑"}
fun chartSecondary(s:GlassSkin)=if(s.id=="industrial"){if(s.dark)Color(0xFFCBC7AA)else Color(0xFF606A48)}else if(s.dark)Color(0xFF8EDDCB)else Color(0xFF287B68)

@Composable fun workspaceTypography():Typography {
    val family=FontFamily(Font(R.font.workbench_sans,FontWeight.Normal),Font(R.font.workbench_sans,FontWeight.Medium),Font(R.font.workbench_sans,FontWeight.SemiBold),Font(R.font.workbench_sans,FontWeight.Bold))
    val t=Typography()
    return Typography(displayLarge=t.displayLarge.copy(fontFamily=family),displayMedium=t.displayMedium.copy(fontFamily=family),displaySmall=t.displaySmall.copy(fontFamily=family),headlineLarge=t.headlineLarge.copy(fontFamily=family),headlineMedium=t.headlineMedium.copy(fontFamily=family),headlineSmall=t.headlineSmall.copy(fontFamily=family),titleLarge=t.titleLarge.copy(fontFamily=family),titleMedium=t.titleMedium.copy(fontFamily=family),titleSmall=t.titleSmall.copy(fontFamily=family),bodyLarge=t.bodyLarge.copy(fontFamily=family),bodyMedium=t.bodyMedium.copy(fontFamily=family),bodySmall=t.bodySmall.copy(fontFamily=family),labelLarge=t.labelLarge.copy(fontFamily=family),labelMedium=t.labelMedium.copy(fontFamily=family),labelSmall=t.labelSmall.copy(fontFamily=family))
}
fun entryDrawing(entry:JSONObject):Int {
    val id=entry.s("icon_id").ifBlank{
        val text=(entry.s("name")+entry.s("url")).lowercase()
        when{ "宝塔" in text->"tower";"github" in text->"github";Regex("飞牛|nas|fn\\.").containsMatchIn(text)->if(Regex("内网|局域|192\\.168").containsMatchIn(text))"nasLocal"else"nasRemote";Regex("作品|work\\.").containsMatchIn(text)->"portfolio";Regex("课表|日历|ics\\.").containsMatchIn(text)->"calendar";Regex("网盘|pan\\.").containsMatchIn(text)->"drive";Regex("新闻|资讯|news\\.").containsMatchIn(text)->"news";Regex("邮件|邮箱|mail\\.").containsMatchIn(text)->"mail";Regex("ai服务|ai助手|ai\\.").containsMatchIn(text)->"ai";Regex("主页|www\\.").containsMatchIn(text)->"home";else->"console"}
    }
    return when(id){"tower"->R.drawable.entry_tower;"github"->R.drawable.entry_github;"nasLocal"->R.drawable.entry_nas_local;"nasRemote"->R.drawable.entry_nas_remote;"home"->R.drawable.entry_home;"news"->R.drawable.entry_news;"calendar"->R.drawable.entry_calendar;"portfolio"->R.drawable.entry_portfolio;"drive"->R.drawable.entry_drive;"ai"->R.drawable.entry_ai;"mail"->R.drawable.entry_mail;"photos"->R.drawable.entry_photos;"flow"->R.drawable.entry_flow;"docs"->R.drawable.entry_docs;"backup"->R.drawable.entry_backup;"network"->R.drawable.entry_network;"tools"->R.drawable.entry_tools;"reader"->R.drawable.entry_reader;"design"->R.drawable.entry_design;else->R.drawable.entry_console}
}
@Composable fun EntryMark(entry:JSONObject,size:Dp=26.dp){Icon(painterResource(entryDrawing(entry)),null,Modifier.size(size),tint=LocalGlass.current.accent)}
