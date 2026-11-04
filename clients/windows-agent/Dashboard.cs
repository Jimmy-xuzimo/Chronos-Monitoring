using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;


sealed class AgentSkin {
 public Color Ink,Muted,Surface,Background,Accent,Gradient,Line,G1,G2,G3; public bool Dark,Industrial,Colorful;
 public static Color C(string s){return ColorTranslator.FromHtml(s);}
 public AgentSkin(Config config){
  Dark=false;Industrial=false;Colorful=true;
  Ink=C("#233044");Muted=C("#59667A");Surface=Color.White;Background=C("#F1F5F8");
  Accent=C("#4C5F9E");G1=C("#D5ECE1");G2=C("#E2DAF4");G3=C("#F1D6CB");
  Gradient=Blend(Surface,Accent,.12f);Line=C("#D2D9E3");
 }
 public Color CardTint(int index){var c=index%3==0?G1:index%3==1?G2:G3;return Blend(Surface,c,Colorful?(Dark?.48f:.7f):.3f);}
 public static Color Blend(Color a,Color b,float t){return Color.FromArgb((int)(a.R+(b.R-a.R)*t),(int)(a.G+(b.G-a.G)*t),(int)(a.B+(b.B-a.B)*t));}
 public static GraphicsPath Round(Rectangle r,int radius){var p=new GraphicsPath();int d=Math.Max(2,radius*2);p.AddArc(r.X,r.Y,d,d,180,90);p.AddArc(r.Right-d,r.Y,d,d,270,90);p.AddArc(r.Right-d,r.Bottom-d,d,d,0,90);p.AddArc(r.X,r.Bottom-d,d,d,90,90);p.CloseFigure();return p;}
}
sealed class GlassPanel:Panel {
 public AgentSkin Skin;public int Tint;
 public GlassPanel(){SetStyle(ControlStyles.UserPaint|ControlStyles.AllPaintingInWmPaint|ControlStyles.OptimizedDoubleBuffer|ControlStyles.SupportsTransparentBackColor,true);BackColor=Color.Transparent;Padding=new Padding(12);}
 protected override void OnPaintBackground(PaintEventArgs e){base.OnPaintBackground(e);if(Skin==null)return;var r=new Rectangle(1,1,Width-3,Height-3);if(r.Width<10||r.Height<10)return;e.Graphics.SmoothingMode=SmoothingMode.AntiAlias;using(var path=AgentSkin.Round(r,Skin.Industrial?5:20))using(var b=new LinearGradientBrush(r,Skin.CardTint(Tint),AgentSkin.Blend(Skin.Surface,Skin.CardTint(Tint+1),.2f),35f))using(var line=new Pen(Skin.Line)){e.Graphics.FillPath(b,path);e.Graphics.DrawPath(line,path);}}
}
sealed class SoftButton:Control {
 public AgentSkin Skin;public bool Primary;
 public SoftButton(){Cursor=Cursors.Hand;Height=32;TabStop=true;AccessibleRole=AccessibleRole.PushButton;SetStyle(ControlStyles.UserPaint|ControlStyles.AllPaintingInWmPaint|ControlStyles.OptimizedDoubleBuffer|ControlStyles.SupportsTransparentBackColor|ControlStyles.Selectable|ControlStyles.StandardClick,true);BackColor=Color.Transparent;MouseEnter+=(s,e)=>Invalidate();MouseLeave+=(s,e)=>Invalidate();GotFocus+=(s,e)=>Invalidate();LostFocus+=(s,e)=>Invalidate();}
 protected override void OnKeyDown(KeyEventArgs e){if(e.KeyCode==Keys.Space||e.KeyCode==Keys.Enter){e.Handled=true;e.SuppressKeyPress=true;OnClick(EventArgs.Empty);}base.OnKeyDown(e);}
 protected override void OnPaint(PaintEventArgs e){if(Skin==null){base.OnPaint(e);return;}e.Graphics.SmoothingMode=SmoothingMode.AntiAlias;bool hover=ClientRectangle.Contains(PointToClient(MousePosition));var r=new Rectangle(1,1,Width-3,Height-3);var fill=Primary?Skin.Accent:Skin.Surface;if(hover)fill=AgentSkin.Blend(fill,Skin.Accent,.12f);using(var path=AgentSkin.Round(r,Skin.Industrial?5:12))using(var b=new SolidBrush(fill))using(var pen=new Pen(Skin.Line)){e.Graphics.FillPath(b,path);if(!Primary)e.Graphics.DrawPath(pen,path);}var ink=Primary?(Skin.Dark?AgentSkin.C("#172232"):Color.White):Skin.Ink;if(!Enabled)ink=Skin.Muted;TextRenderer.DrawText(e.Graphics,Text,Font,r,ink,TextFormatFlags.HorizontalCenter|TextFormatFlags.VerticalCenter|TextFormatFlags.EndEllipsis);if(Focused){using(var pen=new Pen(Skin.Accent,2))using(var focus=AgentSkin.Round(new Rectangle(4,4,Width-9,Height-9),9))e.Graphics.DrawPath(pen,focus);}}
}
sealed class AgentMenuRenderer:ToolStripProfessionalRenderer {
 readonly AgentSkin s;public AgentMenuRenderer(AgentSkin skin){s=skin;}
 protected override void OnRenderToolStripBackground(ToolStripRenderEventArgs e){e.Graphics.Clear(s.Surface);}
 protected override void OnRenderImageMargin(ToolStripRenderEventArgs e){using(var b=new SolidBrush(s.Surface))e.Graphics.FillRectangle(b,e.AffectedBounds);}
 protected override void OnRenderMenuItemBackground(ToolStripItemRenderEventArgs e){using(var b=new SolidBrush(e.Item.Selected?AgentSkin.Blend(s.Surface,s.Accent,.2f):s.Surface))e.Graphics.FillRectangle(b,new Rectangle(Point.Empty,e.Item.Size));}
 protected override void OnRenderItemText(ToolStripItemTextRenderEventArgs e){e.TextColor=s.Ink;base.OnRenderItemText(e);}
 protected override void OnRenderToolStripBorder(ToolStripRenderEventArgs e){using(var pen=new Pen(s.Line))e.Graphics.DrawRectangle(pen,0,0,e.ToolStrip.Width-1,e.ToolStrip.Height-1);}
}
class MainForm:Form {
 Config cfg=App.Read();AgentSkin skin;TableLayoutPanel shell=new TableLayoutPanel(),body=new TableLayoutPanel();
 readonly TextBox server=new TextBox(),node=new TextBox(),token=new TextBox();
 readonly NumericUpDown interval=new NumericUpDown(),timeout=new NumericUpDown();
 readonly CheckBox auto=new CheckBox(),battery=new CheckBox(),processes=new CheckBox(),addresses=new CheckBox();

 readonly Label status=new Label(),last=new Label(),counter=new Label(),cpuValue=new Label(),memValue=new Label(),netValue=new Label(),cpuNote=new Label(),memNote=new Label(),netNote=new Label();
 readonly List<GlassPanel> cards=new List<GlassPanel>();readonly List<SoftButton> buttons=new List<SoftButton>();
 SoftButton pauseButton,sendButton;NotifyIcon tray;bool quitting=false;SemaphoreSlim gate=new SemaphoreSlim(1,1);Metrics monitor;
 readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer();DateTime next=DateTime.MinValue,lastSuccess=DateTime.MinValue,lastRequest=DateTime.MinValue;EventWaitHandle showEvent,exitEvent;RegisteredWaitHandle showWait,exitWait;int successes,failures,streak;readonly Queue<string> events=new Queue<string>();Label eventList=new Label();HttpClient http;object lastSample;
 public MainForm(bool background){
  Text="Chronos Agent · 电脑采集器";Font=new Font("Segoe UI",9);ClientSize=new Size(760,640);FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;StartPosition=FormStartPosition.CenterScreen;Icon=App.ProductIcon;AutoScaleMode=AutoScaleMode.None;DoubleBuffered=true;
  shell.Dock=DockStyle.Fill;shell.Padding=new Padding(16);shell.ColumnCount=1;shell.BackColor=Color.Transparent;Controls.Add(shell);
  var header=new TableLayoutPanel{Dock=DockStyle.Fill,Height=58,ColumnCount=2,BackColor=Color.Transparent};header.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));header.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,128));
  var brand=new FlowLayoutPanel{Dock=DockStyle.Fill,WrapContents=false,BackColor=Color.Transparent};brand.Controls.Add(new PictureBox{Image=App.ProductLogo,SizeMode=PictureBoxSizeMode.Zoom,Size=new Size(36,36),Margin=new Padding(0,2,10,0)});
  var titles=new FlowLayoutPanel{FlowDirection=FlowDirection.TopDown,AutoSize=true,WrapContents=false,Margin=Padding.Empty,BackColor=Color.Transparent};titles.Controls.Add(Label("电脑采集器",18,true));titles.Controls.Add(Label("CHRONOS AGENT · 轻量上报",8,false));brand.Controls.Add(titles);header.Controls.Add(brand,0,0);header.Controls.Add(Label("v"+App.Version+" / 托盘常驻",8,false),1,0);shell.Controls.Add(header);
  var metrics=new TableLayoutPanel{Dock=DockStyle.Fill,Height=110,ColumnCount=3,BackColor=Color.Transparent};for(int i=0;i<3;i++)metrics.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,33.333f));Metric(metrics,"CPU",cpuValue,cpuNote,0);Metric(metrics,"内存",memValue,memNote,1);Metric(metrics,"网络下载",netValue,netNote,2);shell.Controls.Add(metrics);
  var state=new TableLayoutPanel{Dock=DockStyle.Fill,Height=55,ColumnCount=2,BackColor=Color.Transparent};state.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));state.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,228));var stateText=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,WrapContents=false,BackColor=Color.Transparent};status.Text="准备采集…";status.AutoSize=true;status.Font=new Font(Font.FontFamily,9,FontStyle.Bold);last.AutoSize=true;last.Font=new Font(Font.FontFamily,8);stateText.Controls.Add(status);stateText.Controls.Add(last);state.Controls.Add(stateText,0,0);
  var actions=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.RightToLeft,WrapContents=false,BackColor=Color.Transparent};sendButton=Button("立即上传",98,true,async()=>await Cycle(true));pauseButton=Button(cfg.Paused?"恢复上传":"暂停上传",98,false,TogglePause);actions.Controls.Add(sendButton);actions.Controls.Add(pauseButton);state.Controls.Add(actions,1,0);shell.Controls.Add(state);
  body.Dock=DockStyle.Fill;body.Height=342;body.ColumnCount=2;body.BackColor=Color.Transparent;body.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,54));body.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,46));shell.Controls.Add(body);
  var connection=Card();connection.Dock=DockStyle.Fill;body.Controls.Add(connection,0,0);var left=Stack();connection.Controls.Add(left);left.Controls.Add(Label("连接工作台",13,true));left.Controls.Add(Label("连接信息由 Windows 加密保存",8,false));
  server.Text=cfg.Server;node.Text=cfg.Node;token.Text=cfg.Token;token.UseSystemPasswordChar=true;Field(left,"服务器 HTTPS 根地址",server);Field(left,"设备 ID / 本地标注",node);Field(left,"接入 Token",token);
  var linkButtons=new FlowLayoutPanel{Height=39,Dock=DockStyle.Top,BackColor=Color.Transparent,WrapContents=false};linkButtons.Controls.Add(Button("保存并应用",104,true,Save));linkButtons.Controls.Add(Button("打开工作台",104,false,OpenPanel));left.Controls.Add(linkButtons);
  eventList.AutoSize=false;eventList.Height=34;eventList.Dock=DockStyle.Top;eventList.AutoEllipsis=true;eventList.Font=new Font(Font.FontFamily,8);left.Controls.Add(eventList);
  var settings=Card();settings.Dock=DockStyle.Fill;body.Controls.Add(settings,1,0);var right=Stack();settings.Controls.Add(right);right.Controls.Add(Label("采集控制",13,true));right.Controls.Add(Label("暂停时停止采样与上传",8,false));
  var numbers=new TableLayoutPanel{Dock=DockStyle.Top,Height=58,ColumnCount=2,BackColor=Color.Transparent};numbers.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,50));numbers.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,50));interval.Minimum=10;interval.Maximum=300;interval.Value=Math.Max(10,Math.Min(300,cfg.Interval));timeout.Minimum=5;timeout.Maximum=60;timeout.Value=Math.Max(5,Math.Min(60,cfg.Timeout));Number(numbers,"间隔 / 秒",interval,0);Number(numbers,"超时 / 秒",timeout,1);right.Controls.Add(numbers);
  Check(right,auto,"登录 Windows 后自动启动",!App.Demo&&App.Auto);Check(right,battery,"电池供电时暂停",cfg.PauseOnBattery);Check(right,processes,"上传进程名称与资源占用",cfg.IncludeProcesses);Check(right,addresses,"上传网卡 IP 地址",cfg.IncludeAddresses);
  counter.Dock=DockStyle.Top;counter.Height=34;counter.Font=new Font(Font.FontFamily,8);right.Controls.Add(counter);right.Controls.Add(Label("无动画 / 无主题轮询 / 隐藏后不刷新界面",8,false));
  shell.Controls.Add(new Label{Text="关闭窗口后继续托盘运行 · 仅主动上传，不开放入站端口",Dock=DockStyle.Top,Height=23,AutoEllipsis=true,Font=new Font(Font.FontFamily,8),BackColor=Color.Transparent});
  ScaleForDpi();ApplyTheme();events.Enqueue("修改设置后点击「保存并应用」");UpdateEvents();
  if(!App.Demo){tray=new NotifyIcon{Icon=Icon,Visible=true,Text="Chronos Agent · 电脑采集器"};tray.DoubleClick+=(s,e)=>Reveal();BuildMenu();showEvent=new EventWaitHandle(false,EventResetMode.AutoReset,@"Local\ZimoWorkbenchAgentShow-"+Environment.UserName);exitEvent=new EventWaitHandle(false,EventResetMode.AutoReset,@"Local\ZimoWorkbenchAgentExit-"+Environment.UserName);showWait=ThreadPool.RegisterWaitForSingleObject(showEvent,(waitState,timedOut)=>{try{BeginInvoke((Action)Reveal);}catch{}},null,System.Threading.Timeout.Infinite,false);exitWait=ThreadPool.RegisterWaitForSingleObject(exitEvent,(waitState,timedOut)=>{try{BeginInvoke((Action)Quit);}catch{}},null,System.Threading.Timeout.Infinite,false);}
  FormClosing+=(s,e)=>{if(!quitting){e.Cancel=true;Hide();}};
  timer.Interval=1000;timer.Tick+=async(s,e)=>{timer.Stop();if(DateTime.UtcNow<next){Schedule();return;}next=DateTime.UtcNow.AddSeconds(cfg.Interval);await Cycle(false);Schedule();};timer.Start();
  Shown+=async(s,e)=>{if(background)Hide();if(App.Demo){await Cycle(false);if(App.PreviewDirectory!="")CapturePreviews();}};
 }
 void ScaleForDpi(){float dpi;using(var g=CreateGraphics())dpi=g.DpiX/96f;var work=Screen.FromControl(this).WorkingArea;float factor=Math.Min(dpi,Math.Min((work.Width-40)/760f,(work.Height-70)/640f));var fonts=new Dictionary<Control,Font>();Action<Control> remember=null;remember=c=>{fonts[c]=c.Font;foreach(Control child in c.Controls)remember(child);};remember(this);Scale(new SizeF(factor,factor));foreach(var pair in fonts)pair.Key.Font=factor<dpi?new Font(pair.Value.FontFamily,pair.Value.Size*factor/dpi,pair.Value.Style):pair.Value;ClientSize=new Size((int)(760*factor),(int)(640*factor));}
 protected override void OnPaintBackground(PaintEventArgs e){if(skin==null){base.OnPaintBackground(e);return;}var r=ClientRectangle;if(r.Width<1||r.Height<1)return;using(var brush=new LinearGradientBrush(r,skin.G1,skin.G3,35f)){brush.InterpolationColors=new ColorBlend{Colors=new[]{skin.G1,skin.G2,skin.G3},Positions=new[]{0f,.55f,1f}};e.Graphics.FillRectangle(brush,r);}}
 Label Label(string text,float size,bool bold){return new Label{Text=text,Font=new Font(Font.FontFamily,size,bold?FontStyle.Bold:FontStyle.Regular),AutoSize=true,Margin=new Padding(0,0,0,7),BackColor=Color.Transparent};}
 TableLayoutPanel Stack(){var p=new TableLayoutPanel{Dock=DockStyle.Top,AutoSize=true,ColumnCount=1,BackColor=Color.Transparent};p.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));return p;}
 GlassPanel Card(){var c=new GlassPanel{Margin=new Padding(0,0,10,8),Tint=cards.Count};cards.Add(c);return c;}
 SoftButton Button(string text,int width,bool primary,Action action){var b=new SoftButton{Text=text,Width=width,Primary=primary,Margin=new Padding(0,0,8,5),Font=new Font(Font.FontFamily,9)};b.Click+=(s,e)=>action();buttons.Add(b);return b;}
 void Field(TableLayoutPanel host,string text,Control control){var group=new TableLayoutPanel{Dock=DockStyle.Top,Height=48,ColumnCount=1,Margin=new Padding(0,4,0,0),BackColor=Color.Transparent};group.RowStyles.Add(new RowStyle(SizeType.Absolute,19));group.RowStyles.Add(new RowStyle(SizeType.Absolute,26));group.Controls.Add(Label(text,9,false));control.Dock=DockStyle.Top;control.Margin=new Padding(0,2,0,0);control.Font=new Font(Font.FontFamily,9);group.Controls.Add(control);host.Controls.Add(group);}
 void Number(TableLayoutPanel host,string text,NumericUpDown control,int column){var group=Stack();group.Margin=new Padding(0,6,12,0);group.Controls.Add(Label(text,9,false));control.Dock=DockStyle.Top;control.Font=new Font(Font.FontFamily,9);group.Controls.Add(control);host.Controls.Add(group,column,0);}
 void Check(TableLayoutPanel host,CheckBox box,string text,bool value){box.Text=text;box.Checked=value;box.AutoSize=true;box.Padding=new Padding(0,2,0,2);box.Margin=new Padding(0,0,0,4);box.BackColor=Color.Transparent;host.Controls.Add(box);}
 void Metric(TableLayoutPanel host,string name,Label value,Label note,int column){var card=Card();card.Dock=DockStyle.Fill;card.Padding=new Padding(12,5,12,5);var stack=Stack();card.Controls.Add(stack);stack.Controls.Add(Label(name,9,false));value.Text="—";value.Font=new Font(Font.FontFamily,19,FontStyle.Bold);value.Height=34;value.Dock=DockStyle.Top;note.Text="等待采样";note.Height=20;note.Dock=DockStyle.Top;note.Font=new Font(Font.FontFamily,9);stack.Controls.Add(value);stack.Controls.Add(note);host.Controls.Add(card,column,0);}
 void ApplyTheme(){skin=new AgentSkin(cfg);BackColor=skin.Background;ForeColor=skin.Ink;foreach(var c in cards){c.Skin=skin;c.Invalidate();}ThemeControls(this);foreach(var b in buttons){b.Skin=skin;b.Invalidate();}if(tray!=null)BuildMenu();Invalidate(true);}
 void ThemeControls(Control parent){foreach(Control c in parent.Controls){c.ForeColor=skin.Ink;if(c is TextBox||c is NumericUpDown)c.BackColor=skin.Surface;else if(c is Label&&c.Font.Size<=10)c.ForeColor=skin.Muted;ThemeControls(c);}}
 void BuildMenu(){if(tray==null)return;var old=tray.ContextMenuStrip;var menu=new ContextMenuStrip{Renderer=new AgentMenuRenderer(skin),ShowImageMargin=false};menu.Items.Add("打开主界面",null,(s,e)=>Reveal());menu.Items.Add(cfg.Paused?"恢复上传":"暂停上传",null,(s,e)=>TogglePause());menu.Items.Add("立即上传",null,async(s,e)=>await Cycle(true));menu.Items.Add("打开工作台",null,(s,e)=>OpenPanel());menu.Items.Add(new ToolStripSeparator());menu.Items.Add("退出采集器",null,(s,e)=>Quit());tray.ContextMenuStrip=menu;if(old!=null)old.Dispose();}
 void Reveal(){if(quitting)return;if(lastSample!=null)UpdateMetrics(lastSample);UpdateClock();Show();WindowState=FormWindowState.Normal;Activate();}
 void Quit(){if(quitting)return;quitting=true;timer.Stop();if(showWait!=null)showWait.Unregister(null);if(exitWait!=null)exitWait.Unregister(null);if(tray!=null){tray.Visible=false;tray.Dispose();}if(http!=null)http.Dispose();if(showEvent!=null)showEvent.Dispose();if(exitEvent!=null)exitEvent.Dispose();Close();}
 void OpenPanel(){Uri uri;if(Uri.TryCreate(cfg.Server,UriKind.Absolute,out uri)&&uri.Scheme=="https")Process.Start(new ProcessStartInfo(uri.AbsoluteUri){UseShellExecute=true});}
 internal static bool ValidServer(string text,out Uri uri){return Uri.TryCreate(text.Trim(),UriKind.Absolute,out uri)&&uri.Scheme=="https"&&string.IsNullOrEmpty(uri.UserInfo)&&uri.AbsolutePath=="/"&&string.IsNullOrEmpty(uri.Query)&&string.IsNullOrEmpty(uri.Fragment);}
 void Save(){Uri uri;if(!ValidServer(server.Text,out uri)||string.IsNullOrWhiteSpace(node.Text)||string.IsNullOrWhiteSpace(token.Text)){SetState("请填写 HTTPS 根地址、设备 ID 和 Token",true);return;}var old=cfg;var updated=new Config{Server=uri.AbsoluteUri.TrimEnd('/'),Node=node.Text.Trim(),Token=token.Text.Trim(),Interval=(int)interval.Value,Timeout=(int)timeout.Value,Paused=cfg.Paused,PauseOnBattery=battery.Checked,IncludeProcesses=processes.Checked,IncludeAddresses=addresses.Checked,Theme=cfg.Theme,Mode=cfg.Mode};try{App.Save(updated);if(!App.Demo)App.Auto=auto.Checked;cfg=updated;next=DateTime.MinValue;Schedule();streak=0;SetState("配置已保存，下一次采样使用新设置",false);Record("设置已更新");}catch{cfg=old;SetState("保存未完成，请检查目录权限",true);}}
 void TogglePause(){bool old=cfg.Paused;cfg.Paused=!old;try{App.Save(cfg);pauseButton.Text=cfg.Paused?"恢复上传":"暂停上传";SetState(cfg.Paused?"已暂停采集与上传":"上传已恢复",false);next=DateTime.MinValue;Schedule();BuildMenu();}catch{cfg.Paused=old;SetState("暂停状态保存失败",true);}}
 void SetState(string text,bool warning){if(quitting)return;status.Text=text;status.ForeColor=warning?(skin.Dark?AgentSkin.C("#F4C08F"):AgentSkin.C("#975B27")):skin.Ink;}
 void Record(string text){events.Enqueue(DateTime.Now.ToString("HH:mm:ss")+"  "+text);while(events.Count>2)events.Dequeue();UpdateEvents();}
 void UpdateEvents(){eventList.Text=string.Join("\n",events.ToArray());}
 void Schedule(){if(quitting||App.Demo)return;timer.Stop();timer.Interval=cfg.Paused?60000:(int)Math.Max(1000,Math.Min(60000,(next-DateTime.UtcNow).TotalMilliseconds));timer.Start();}
 void UpdateClock(){if(quitting)return;last.Text=lastSuccess==DateTime.MinValue?"尚无成功上传 · 等待连接":"最近成功 "+lastSuccess.ToString("HH:mm:ss")+" · 间隔 "+cfg.Interval+" 秒";counter.Text="本次运行：成功 "+successes+" 次 · 失败 "+failures+" 次";}
 async Task Cycle(bool manual){if(quitting||!await gate.WaitAsync(0))return;var c=cfg;sendButton.Enabled=false;
  try{
   if(!App.Demo&&(c.Paused||cfg.Paused)){SetState("已暂停采集与上传",false);return;}
   if(!App.Demo&&c.PauseOnBattery&&SystemInformation.PowerStatus.PowerLineStatus==PowerLineStatus.Offline){SetState("电池供电 · 已暂停采集与上传",false);return;}
   if(!App.Demo&&(DateTime.UtcNow-lastRequest).TotalSeconds<6){next=lastRequest.AddSeconds(6);SetState("刚刚已上传 · 请稍候再试",false);return;}
   var sample=App.Demo?DemoSample():await Task.Run(()=>{if(monitor==null)monitor=new Metrics();return monitor.Collect(c.IncludeProcesses,c.IncludeAddresses);});
   if(quitting)return;lastSample=sample;if(Visible||App.Demo)UpdateMetrics(sample);if(App.Demo){successes++;lastSuccess=DateTime.Now;SetState("演示模式 · 不连接真实服务器",false);return;}
   if(c.Paused||cfg.Paused){SetState("已暂停采集与上传",false);return;}
   if(c.PauseOnBattery&&SystemInformation.PowerStatus.PowerLineStatus==PowerLineStatus.Offline){SetState("电池供电 · 已按设置暂停上传",false);return;}
   if(string.IsNullOrWhiteSpace(c.Token)){SetState("本地采样正常 · 请配置接入凭据",true);return;}
   Uri origin;if(!ValidServer(c.Server,out origin)){SetState("服务器地址无效，请重新保存连接设置",true);return;}
   lastRequest=DateTime.UtcNow;
   if(http==null)http=new HttpClient(new HttpClientHandler{AllowAutoRedirect=false}){Timeout=System.Threading.Timeout.InfiniteTimeSpan};
   using(var cancel=new CancellationTokenSource(TimeSpan.FromSeconds(Math.Max(5,Math.Min(60,c.Timeout)))))
   using(var request=new HttpRequestMessage(HttpMethod.Post,c.Server.TrimEnd('/')+"/api/agent/report")){
    request.Headers.Authorization=new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer",c.Token);
    request.Content=new StringContent(App.Json.Serialize(sample),System.Text.Encoding.UTF8,"application/json");
    using(var response=await http.SendAsync(request,cancel.Token)){if(!response.IsSuccessStatusCode)throw new InvalidOperationException("HTTP "+(int)response.StatusCode);}
   }
   if(quitting)return;successes++;streak=0;lastSuccess=DateTime.Now;next=DateTime.UtcNow.AddSeconds(cfg.Interval);SetState(cfg.Paused?"上传已暂停 · 当前请求已结束":"上传成功 · 连接正常",false);WriteStatus("online",null);if(successes==1)Record("首次上传成功");
  }catch(Exception e){if(quitting)return;failures++;streak++;string message=e is InvalidOperationException&&e.Message.StartsWith("HTTP ")?e.Message:"网络或采集异常";SetState("上传未完成 · "+message,true);Record(message+"，稍后重试");next=DateTime.UtcNow.AddSeconds(Math.Min(300,c.Interval*Math.Pow(2,Math.Min(streak,4))));WriteStatus("retrying",e.GetType().Name);
  }finally{gate.Release();if(!quitting){sendButton.Enabled=true;if(Visible)UpdateClock();Schedule();}}
 }
 void UpdateMetrics(object sample){var d=App.Json.Deserialize<Dictionary<string,object>>(App.Json.Serialize(sample));var cpu=(Dictionary<string,object>)d["cpu"];var mem=(Dictionary<string,object>)d["mem"];var net=(Dictionary<string,object>)d["net"];cpuValue.Text=Convert.ToDouble(cpu["total"]).ToString("0.#")+"%";memValue.Text=Convert.ToDouble(mem["percent"]).ToString("0.#")+"%";netValue.Text=Bytes(Convert.ToDouble(net["rx"]))+"/s";cpuNote.Text=(App.Demo?8:Environment.ProcessorCount)+" 核 · 当前使用率";memNote.Text=Bytes(Convert.ToDouble(mem["used"]))+" / "+Bytes(Convert.ToDouble(mem["total"]));netNote.Text="↑ "+Bytes(Convert.ToDouble(net["tx"]))+"/s · 实时速率";}

 static string Bytes(double n){string[] units={"B","KB","MB","GB","TB"};int i=0;while(n>=1024&&i<units.Length-1){n/=1024;i++;}return n.ToString(i>1?"0.#":"0")+" "+units[i];}
 void WriteStatus(string state,string error){if(App.Demo)return;try{Directory.CreateDirectory(App.Data);File.WriteAllText(Path.Combine(App.Data,"status.json"),App.Json.Serialize(new{state=state,last_attempt=DateTimeOffset.UtcNow.ToUnixTimeSeconds(),node_id=cfg.Node,error_type=error}));}catch{}}
 static object DemoSample(){return new{cpu=new{total=18.6},mem=new{percent=42.3,used=7267085844L,total=17179869184L},net=new{rx=34816,tx=8192}};}
 void CapturePreviews(){timer.Stop();Directory.CreateDirectory(App.PreviewDirectory);ApplyTheme();PerformLayout();using(var image=new Bitmap(Width,Height)){DrawToBitmap(image,new Rectangle(0,0,Width,Height));image.Save(Path.Combine(App.PreviewDirectory,"agent-compact.png"),System.Drawing.Imaging.ImageFormat.Png);}Quit();}
}
