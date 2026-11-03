package top.xuzimo.workbench

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.lifecycle.ViewModelProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import android.graphics.Bitmap

@RunWith(AndroidJUnit4::class)
class WorkspaceV2Test {
 @get:Rule val rule=createAndroidComposeRule<MainActivity>()
 private val fixture="http://10.0.2.2:5094"
 private fun model()=ViewModelProvider(rule.activity)[WorkspaceModel::class.java]
 private fun login(){rule.waitUntil(45000){!model().booting};if(!model().signedIn||model().api?.origin!=fixture){rule.runOnUiThread{model().login(fixture,"demo","fixture-only-password")}};rule.waitUntil(45000){model().signedIn&&model().overview.rows("nodes").size==3&&model().homeHistories.size==3&&!model().busy}}
 private fun nav(name:String){rule.onNodeWithTag("navigation-dock").onChildren().filter(hasClickAction()).fetchSemanticsNodes();rule.onAllNodesWithContentDescription(name).onLast().performClick();rule.waitForIdle()}
 private fun photo(name:String){rule.waitForIdle();android.os.SystemClock.sleep(500);val i=InstrumentationRegistry.getInstrumentation();val dir=File(i.targetContext.getExternalFilesDir(null),"qa-v2").apply{mkdirs()};i.uiAutomation.takeScreenshot().let{image->File(dir,"$name.png").outputStream().use{image.compress(Bitmap.CompressFormat.PNG,100,it)};image.recycle()}}
 @Test fun nativeFleetAndPages(){
  login();rule.onNodeWithTag("home-list").performScrollToNode(hasText("NAS"));rule.onNodeWithText("NAS",useUnmergedTree=true).assertExists();assertEquals(3,model().overview.rows("nodes").size);photo("home-light")
  nav("入口");rule.onNodeWithTag("entries-grid").assertExists();rule.onAllNodesWithText("作品集").onFirst().performClick();rule.onNodeWithText("打开入口").assertExists();rule.onNodeWithText("分享链接").assertExists();rule.activityRule.scenario.onActivity{it.onBackPressedDispatcher.onBackPressed()};rule.waitForIdle()
  nav("课表");rule.onNodeWithText("月历").performClick();rule.onNodeWithTag("calendar-list").assertExists();photo("calendar")
  nav("更多");rule.onNodeWithText("设备",substring=false).performClick();rule.onNodeWithText("飞牛 NAS · Demo").performClick();rule.onNodeWithText("网站",substring=false).assertDoesNotExist();rule.onNodeWithText("存储").performClick();rule.onAllNodesWithText("C:").onFirst().assertExists();rule.onNodeWithText("云服务器 · Demo").performClick();rule.onNodeWithText("网站",substring=false).performClick();rule.onNodeWithText("示例服务",substring=true).assertExists();photo("cloud-sites")
  nav("更多");rule.onNodeWithText("项目",substring=false).performClick();rule.onNodeWithText("Pull Request").performClick();rule.onAllNodesWithText("CI 正常 · 审阅 已批准").onFirst().assertExists();photo("github")
  nav("更多");rule.onNodeWithText("AI 资讯").performClick();rule.onAllNodesWithText("研究前沿").onFirst().performClick();rule.onNodeWithText("多模态研究的新进展与开放评测").assertExists();photo("news")
 }
 @Test fun appearancesStayInApp(){
  login();nav("入口")
  for(id in skinIds)for(mode in listOf("浅色","深色")){rule.runOnUiThread{model().updateAppearance(id,mode)};rule.waitForIdle();rule.onNodeWithTag("entries-grid").assertExists();assertFalse(rule.activity.isFinishing);assertEquals(id,model().style);if(id in listOf("macaron","industrial"))photo("$id-$mode")}
  rule.runOnUiThread{model().updateEffects("省电")};rule.waitForIdle();rule.onNodeWithTag("entries-grid").assertExists();rule.runOnUiThread{rule.activity.recreate()};rule.waitUntil(45000){model().signedIn&&!model().booting};assertEquals("industrial",model().style);assertEquals("省电",model().effects);rule.onNodeWithTag("entries-grid").assertExists()
  nav("更多");rule.onNodeWithText("外观").performClick();rule.onNodeWithText("彩色").performClick();rule.onNodeWithText("浅色").performClick();assertEquals("macaron",model().style);photo("appearance-picker")
 }
 @Test fun responsive(){
  login();val profile=InstrumentationRegistry.getArguments().getString("profile")?:"phone";rule.runOnUiThread{model().updateAppearance("macaron","浅色");model().updateEffects("标准")};rule.waitForIdle();photo("$profile-home");rule.onNodeWithTag("home-list").performScrollToNode(hasText("NAS"));photo("$profile-fleet");nav("入口");rule.onNodeWithTag("entries-grid").assertExists();photo("$profile-entries");nav("课表");rule.onNodeWithText("月历").performClick();photo("$profile-calendar");nav("更多");rule.onNodeWithText("设置").performClick();rule.onNodeWithText("光影与风格").assertExists();photo("$profile-settings");rule.runOnUiThread{model().updateAppearance("industrial","深色")};rule.waitForIdle();photo("$profile-industrial")
 }
 @Test fun sourceAndMaintenanceContract()=runBlocking{
  val api=WorkspaceApi(fixture);assertFalse(api.call("/api/session").optBoolean("authenticated"));try{api.call("/api/overview");fail("Private data must require login")}catch(e:ApiFailure){assertEquals(401,e.code)}
  api.call("/api/login","POST",JSONObject().put("username","demo").put("password","fixture-only-password"));val c=api.call("/api/config");assertFalse(c.has("github_token"));assertFalse(c.has("password"));assertEquals(3,api.call("/api/nodes").rows("items").size)
  for(range in listOf("1h","24h","7d","30d"))assertTrue(api.call("/api/history?range=$range&node=nas-test").rows("points").isNotEmpty())
  val saved=c.obj("retention");try{api.call("/api/config","PUT",JSONObject().put("retention",JSONObject(saved.toString()).put("history_days",32)));assertEquals(32,api.call("/api/config").obj("retention").optInt("history_days"))}finally{api.call("/api/config","PUT",JSONObject().put("retention",saved))}
  assertTrue(api.call("/api/services/site/history").rows("checks").isNotEmpty());api.call("/api/logout","POST",JSONObject());Unit
 }
}
