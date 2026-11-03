package top.xuzimo.workbench

import android.os.Build
import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.*
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.*
import androidx.compose.ui.viewinterop.AndroidView
import com.qmdeve.liquidglass.widget.LiquidGlassView

data class GlassSkin(val id:String,val title:String,val subtitle:String,val accent:Color,val glow:Color,val bloom:Color,val base:Color,val ink:Color,val muted:Color,val dark:Boolean)
val skinIds=listOf("macaron","mint","sky","lavender","peach","rose","ice","lemon","cocoa","industrial")
fun skin(id:String,dark:Boolean):GlassSkin {
 val key=when(id){"ocean"->"macaron";"aurora"->"rose";"graphite"->"cocoa";else->id}
 val values=when(key){
  "macaron"->GlassSkin(key,"彩色","",Color(0xFF42566D),Color(0xFFD4E8DF),Color(0xFFDED9EF),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  "mint"->GlassSkin(key,"薄荷绿","",Color(0xFF246850),Color(0xFFC6E9DD),Color(0xFFD5E7F3),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  "sky"->GlassSkin(key,"天空蓝","",Color(0xFF375FA1),Color(0xFFC8DEF5),Color(0xFFD8CFF1),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  "lavender"->GlassSkin(key,"薰衣紫","",Color(0xFF655192),Color(0xFFD9D0EF),Color(0xFFEEE0EF),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  "peach"->GlassSkin(key,"蜜桃橙","",Color(0xFF87503B),Color(0xFFF2D5C1),Color(0xFFECD2D7),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  "rose"->GlassSkin(key,"玫瑰粉","",Color(0xFF8D4564),Color(0xFFEBCDDD),Color(0xFFE5D9EE),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  "ice"->GlassSkin(key,"冰川青","",Color(0xFF2C647B),Color(0xFFC5E6EC),Color(0xFFD1DDF1),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  "lemon"->GlassSkin(key,"奶油黄","",Color(0xFF606C30),Color(0xFFEEE7BD),Color(0xFFDCE8C9),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  "cocoa"->GlassSkin(key,"可可棕","",Color(0xFF725344),Color(0xFFE8D8CA),Color(0xFFE6DFD6),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  "industrial"->GlassSkin(key,"工业废土","",Color(0xFF8C421C),Color(0xFFD6D0C3),Color(0xFFC8C5BC),Color(0xFF131922),Color(0xFFF4F7FC),Color(0xFFC9D3E2),dark)
  else->return skin("macaron",dark)
 }
 val darkAccent=when(key){
  "macaron"->Color(0xFFD5E1F4)
  "mint"->Color(0xFF8EDFC0)
  "sky"->Color(0xFFA5C7FA)
  "lavender"->Color(0xFFC7B6F1)
  "peach"->Color(0xFFF2C4A9)
  "rose"->Color(0xFFEDB2CF)
  "ice"->Color(0xFFA1DCEA)
  "lemon"->Color(0xFFD9DF9C)
  "cocoa"->Color(0xFFDEC5B4)
  "industrial"->Color(0xFFF4B47D)
  else->Color(0xFFD5E1F4)
 }
 val industrial=key=="industrial"
 return values.copy(accent=if(dark)darkAccent else values.accent,base=if(industrial){if(dark)Color(0xFF191B1B)else Color(0xFFDCD7CB)}else if(dark)Color(0xFF131922)else Color(0xFFF2F5F6),ink=if(dark)Color(0xFFF4F7FC)else Color(0xFF1D293B),muted=if(dark)Color(0xFFC9D3E2)else Color(0xFF4E5E74))
}
val LocalGlassEffects=staticCompositionLocalOf{"标准"}
val LocalGlass=staticCompositionLocalOf{skin("macaron",false)}
fun glassColors(s:GlassSkin):ColorScheme=if(s.dark)darkColorScheme(primary=s.accent,onPrimary=s.base,primaryContainer=lerp(s.base,s.accent,.16f),onPrimaryContainer=s.ink,secondary=s.accent,secondaryContainer=lerp(s.base,s.glow,.12f),onSecondaryContainer=s.ink,background=s.base,surface=lerp(s.base,s.ink,.055f),surfaceVariant=lerp(s.base,s.ink,.12f),onSurface=s.ink,onSurfaceVariant=s.muted,outline=s.muted.copy(alpha=.5f))else lightColorScheme(primary=s.accent,primaryContainer=lerp(s.base,s.accent,.12f),onPrimaryContainer=s.ink,secondary=s.accent,secondaryContainer=lerp(s.base,s.glow,.18f),onSecondaryContainer=s.ink,background=s.base,surface=lerp(s.base,Color.White,.65f),surfaceVariant=lerp(s.base,s.accent,.08f),onSurface=s.ink,onSurfaceVariant=s.muted,outline=s.muted.copy(alpha=.5f))

/** QmDeve LiquidGlassView is the sole glass renderer; Compose supplies crisp content. */
@Composable fun GlassCard(modifier:Modifier=Modifier,inset:Dp=16.dp,radius:Dp=26.dp,spacing:Dp=6.dp,content:@Composable ColumnScope.()->Unit){
    val effects=LocalGlassEffects.current;val s=LocalGlass.current;val source=LocalLiquidSource.current;val density=LocalDensity.current
    val corner=when(s.id){"industrial"->4.dp;"graphite"->18.dp;else->radius}
    val tint=if(s.dark)s.base else Color.White
    val key=listOf(s.id,s.dark,corner.value,density.density,effects)
    Box(modifier.fillMaxWidth().clip(RoundedCornerShape(corner)).border(if(s.id=="industrial")1.dp else .7.dp,s.ink.copy(alpha=if(s.dark).15f else .09f),RoundedCornerShape(corner))){
        if(effects!="省电")AndroidView(modifier=Modifier.matchParentSize(),factory={context->object:LiquidGlassView(context){override fun onSizeChanged(w:Int,h:Int,oldw:Int,oldh:Int){super.onSizeChanged(w,h,oldw,oldh);clipBounds=android.graphics.Rect(0,0,w,h)}}.apply{
            layoutParams=ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT)
            importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO
            isFocusable=false
            clipChildren=true;clipToPadding=true
            if(source!=null)bind(source)
        }},update={glass->if(glass.tag!=key){glass.tag=key
            glass.setCornerRadius(with(density){corner.toPx()})
            glass.setRefractionHeight(with(density){16.dp.toPx()})
            glass.setRefractionOffset(with(density){42.dp.toPx()})
            glass.setDispersion(if(s.id=="industrial").1f else if(effects=="增强").3f else .16f)
            glass.setBlurRadius(with(density){(if(s.id=="industrial")3.dp else if(effects=="增强")10.dp else 6.dp).toPx()})
            glass.setTintColorRed(tint.red);glass.setTintColorGreen(tint.green);glass.setTintColorBlue(tint.blue)
            glass.setTintAlpha(if(s.dark).19f else .14f)
            glass.setDraggableEnabled(false);glass.setElasticEnabled(false);glass.setTouchEffectEnabled(false)
        }})
        Box(Modifier.matchParentSize().background(if(s.dark)(if(s.id=="industrial")s.base else Color(0xFF1D2634)).copy(alpha=.78f)else Color.White.copy(alpha=.66f)))
        if(s.id!="industrial") androidx.compose.foundation.Canvas(Modifier.matchParentSize()){
            drawRect(Brush.linearGradient(listOf(s.glow.copy(alpha=if(s.dark).07f else .12f),Color.Transparent,s.bloom.copy(alpha=if(s.dark).045f else .09f))))
            drawLine(Color.White.copy(alpha=if(s.dark).22f else .8f),androidx.compose.ui.geometry.Offset(corner.toPx(),.7.dp.toPx()),androidx.compose.ui.geometry.Offset(size.width-corner.toPx(),.7.dp.toPx()),1.dp.toPx())
        }
        if(s.id=="industrial") androidx.compose.foundation.Canvas(Modifier.matchParentSize()){val stroke=1.dp.toPx();val l=8.dp.toPx();val d=6.dp.toPx();for(x in listOf(d,size.width-d))for(y in listOf(d,size.height-d)){val dx=if(x==d)l else -l;val dy=if(y==d)l else -l;drawLine(s.accent.copy(alpha=.5f),androidx.compose.ui.geometry.Offset(x,y),androidx.compose.ui.geometry.Offset(x+dx,y),stroke);drawLine(s.accent.copy(alpha=.5f),androidx.compose.ui.geometry.Offset(x,y),androidx.compose.ui.geometry.Offset(x,y+dy),stroke)}}
        Column(Modifier.padding(inset),verticalArrangement=Arrangement.spacedBy(spacing),content=content)
    }
}

@Composable fun GlassStylePicker(model:WorkspaceModel){
    val dark=when(model.theme){"深色"->true;"浅色"->false;else->isSystemInDarkTheme()}
    Column(Modifier.fillMaxWidth(),verticalArrangement=Arrangement.spacedBy(12.dp)){
        Text("光影与风格",style=MaterialTheme.typography.titleMedium)
        Chips(listOf("浅色","深色"),if(dark)"深色"else"浅色",{model.updateAppearance(model.style,it)})
        skinIds.chunked(2).forEach{row->Row(horizontalArrangement=Arrangement.spacedBy(10.dp)){row.forEach{id->
            val preview=skin(id,dark);val selected=model.style==id;val shape=workbenchShape(14.dp)
            Row(Modifier.weight(1f).heightIn(min=56.dp).clip(shape).background(if(selected)LocalGlass.current.accent.copy(alpha=.12f)else LocalGlass.current.ink.copy(alpha=.035f)).border(if(selected)1.5.dp else .6.dp,LocalGlass.current.accent.copy(alpha=if(selected).65f else .16f),shape).clickable{model.updateAppearance(id,model.theme)}.padding(12.dp),verticalAlignment=Alignment.CenterVertically){
                Box(Modifier.size(21.dp).background(preview.glow,workbenchShape(100.dp)))
                Text(preview.title,Modifier.weight(1f).padding(start=8.dp),fontSize=12.sp,fontWeight=androidx.compose.ui.text.font.FontWeight.Medium)
                if(selected)Text("✓",color=LocalGlass.current.accent,fontSize=12.sp)
            }
        }}}
        Text("光影强度",style=MaterialTheme.typography.labelLarge)
        Chips(listOf("标准","增强","省电"),model.effects,model::updateEffects)
        Caption("主题保存在此设备；业务数据与配置由服务器维护。")
    }
}
