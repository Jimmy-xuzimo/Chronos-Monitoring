using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Windows.Forms;

static class AgentTests {
 static IEnumerable<Control> All(Control root){foreach(Control c in root.Controls){yield return c;foreach(var child in All(c))yield return child;}}
 static int checks;
 static void Check(bool value,string name){if(!value)throw new Exception(name);checks++;}
 [STAThread]static void Main(){Application.EnableVisualStyles();
  Uri uri;foreach(var good in new[]{"https://panel.example.com","https://panel.example.com/"})Check(MainForm.ValidServer(good,out uri),"HTTPS root");
  foreach(var bad in new[]{"http://panel.example.com","https://u:p@panel.example.com","https://panel.example.com/path","https://panel.example.com/?token=x","https://panel.example.com/#x"})Check(!MainForm.ValidServer(bad,out uri),"Reject invalid origin");
  var old=App.Json.Deserialize<Config>("{\"Server\":\"https://panel.example.com\",\"Node\":\"example\",\"Token\":\"fictional\",\"Interval\":10,\"Paused\":true}");
  Check(old.IncludeProcesses&&old.IncludeAddresses&&old.Timeout==12,"Legacy defaults");Check(old.Paused&&old.Mode=="system","Legacy pause and appearance");
  string original=App.Data;bool demo=App.Demo;var folder=Path.Combine(Path.GetTempPath(),"ChronosAgentTests-"+Guid.NewGuid().ToString("N"));
  try{App.Demo=false;App.Data=folder;old.Theme="industrial";old.IncludeProcesses=false;old.IncludeAddresses=false;old.PauseOnBattery=true;old.Timeout=25;App.Save(old);var read=App.Read();Check(read.Theme=="industrial"&&!read.IncludeProcesses&&!read.IncludeAddresses&&read.PauseOnBattery&&read.Timeout==25,"Encrypted config round trip");Check(!System.Text.Encoding.UTF8.GetString(File.ReadAllBytes(Path.Combine(folder,"credentials.bin"))).Contains("fictional"),"No plaintext credential");}
  finally{App.Data=original;App.Demo=demo;if(Directory.Exists(folder))Directory.Delete(folder,true);}
  var metrics=new Metrics();var sample=App.Json.Deserialize<Dictionary<string,object>>(App.Json.Serialize(metrics.Collect(false,false)));
  Check(((ArrayList)sample["processes"]).Count==0,"Process opt-out");
  var net=(Dictionary<string,object>)sample["net"];foreach(Dictionary<string,object> nic in (ArrayList)net["ifaces"])Check(((ArrayList)nic["addresses"]).Count==0,"Address opt-out");
  Check(sample.ContainsKey("cpu")&&sample.ContainsKey("mem")&&sample.ContainsKey("disks"),"Required metrics preserved");
  var fixedSkin=new AgentSkin(new Config{Theme="industrial",Mode="dark"});Check(!fixedSkin.Dark&&fixedSkin.G1!=fixedSkin.G2&&fixedSkin.G2!=fixedSkin.G3,"Fixed colorful appearance ignores legacy theme");
  using(var b=new SoftButton()){int clicks=0;b.Click+=(s,e)=>clicks++;var key=typeof(SoftButton).GetMethod("OnKeyDown",System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.NonPublic);key.Invoke(b,new object[]{new KeyEventArgs(Keys.Enter)});key.Invoke(b,new object[]{new KeyEventArgs(Keys.Space)});Check(clicks==2,"Custom button keyboard activation");Check(b.AccessibleRole==AccessibleRole.PushButton&&b.TabStop,"Button accessibility");}
  App.Demo=true;using(var form=new MainForm(false)){form.Show();Application.DoEvents();Check(form.Icon!=null&&form.ClientSize.Width>=650,"Form initial layout");Check(!All(form).OfType<ComboBox>().Any(),"No theme controls");Check(!All(form).OfType<ScrollableControl>().Any(c=>c.AutoScroll),"No scrolling");Check(form.FormBorderStyle==FormBorderStyle.FixedSingle&&!form.MaximizeBox,"Fixed compact window");var flags=System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.NonPublic;var settings=(Config)typeof(MainForm).GetField("cfg",flags).GetValue(form);settings.Paused=true;typeof(MainForm).GetField("lastSample",flags).SetValue(form,null);App.Demo=false;((System.Threading.Tasks.Task)typeof(MainForm).GetMethod("Cycle",flags).Invoke(form,new object[]{false})).GetAwaiter().GetResult();Check(typeof(MainForm).GetField("monitor",flags).GetValue(form)==null&&typeof(MainForm).GetField("lastSample",flags).GetValue(form)==null,"Pause skips real sampling");Check(typeof(MainForm).GetField("http",flags).GetValue(form)==null,"Pause skips network client");App.Demo=true;form.Close();}
  Console.WriteLine(checks+" checks passed; no real credentials or business data printed.");
 }
}

