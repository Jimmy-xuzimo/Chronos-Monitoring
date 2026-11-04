using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Management;
using System.Net;
using System.Net.Http;
using System.Net.NetworkInformation;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;
[assembly:System.Reflection.AssemblyVersion("1.2.0.0")]
[assembly:System.Reflection.AssemblyFileVersion("1.2.0.0")]

class Config { public string Server="https://panel.example.com", Node="", Token=""; public int Interval=10; public bool Paused=false, PauseOnBattery=false, IncludeProcesses=true, IncludeAddresses=true; public int Timeout=12; public string Theme="macaron", Mode="system"; }
static class App {
 public static string Data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),".zimo-workbench-agent");
 public static string Home=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),"Applications","ZimoWorkbenchAgent");
 public const string Version="1.2.0"; public static bool Demo=false; public static string PreviewDirectory="";
 public static JavaScriptSerializer Json=new JavaScriptSerializer();
 public static string Exe { get { return Path.Combine(Home,"WorkbenchAgent.exe"); } }
 public static Config Read(){if(Demo)return new Config{Server="https://panel.example.com",Node="example-pc",Theme="macaron",Mode="light"};try{return Json.Deserialize<Config>(Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(Path.Combine(Data,"credentials.bin")),null,DataProtectionScope.CurrentUser)));}catch{return new Config();}}
 public static void Save(Config c){if(Demo)return;Directory.CreateDirectory(Data);var p=Path.Combine(Data,"credentials.bin");File.WriteAllBytes(p+".tmp",ProtectedData.Protect(Encoding.UTF8.GetBytes(Json.Serialize(c)),null,DataProtectionScope.CurrentUser));if(File.Exists(p))File.Replace(p+".tmp",p,null);else File.Move(p+".tmp",p);}
 public static bool Auto {get {using(var k=Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run"))return k!=null&&k.GetValue("ZimoWorkbenchAgent")!=null;} set {using(var k=Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run")){if(value)k.SetValue("ZimoWorkbenchAgent","\""+Exe+"\" --background");else k.DeleteValue("ZimoWorkbenchAgent",false);}}}
 public static void Shortcut(string name,string target,string args){var t=Type.GetTypeFromProgID("WScript.Shell");dynamic sh=Activator.CreateInstance(t);dynamic s=sh.CreateShortcut(name);s.TargetPath=target;s.Arguments=args;s.WorkingDirectory=Home;s.Save();Marshal.FinalReleaseComObject(s);Marshal.FinalReleaseComObject(sh);}
 [STAThread] public static void Main(string[] args){Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
 if(args.Contains("--install")){Install(args.Contains("--silent"));return;}if(args.Contains("--uninstall")){Uninstall();return;}
 if(args.Contains("--sample")){ConsoleSample();return;}
 int di=Array.IndexOf(args,"--data-dir");if(di>=0&&di+1<args.Length)Data=Path.GetFullPath(args[di+1]);
 Demo=args.Contains("--demo");int pi=Array.IndexOf(args,"--preview");if(pi>=0){if(!Demo||pi+1>=args.Length)throw new ArgumentException("Preview requires --demo and output directory");PreviewDirectory=Path.GetFullPath(args[pi+1]);}
 if(Demo){Application.Run(new MainForm(false));return;}
 bool own;using(var mutex=new Mutex(true,@"Local\ZimoWorkbenchAgent-"+Environment.UserName,out own)){if(!own){EventWaitHandle.OpenExisting(@"Local\ZimoWorkbenchAgentShow-"+Environment.UserName).Set();return;}Application.Run(new MainForm(args.Contains("--background")));}}
 public static void Install(bool silent){if(!silent&&MessageBox.Show("安装我的工作台 · 电脑采集器？\n将创建开始菜单入口并默认登录自启动。","我的工作台",MessageBoxButtons.OKCancel)!=DialogResult.OK)return;
 bool wasInstalled=File.Exists(Exe);bool startup=wasInstalled?Auto:true;
 StopRunning();
 Directory.CreateDirectory(Home);Directory.CreateDirectory(Data);
 using(var stream=typeof(App).Assembly.GetManifestResourceStream("AgentPayload")){if(stream==null)throw new Exception("安装文件不完整");using(var f=File.Create(Exe+".new"))stream.CopyTo(f);}
 if(File.Exists(Exe))File.Replace(Exe+".new",Exe,Exe+".previous");else File.Move(Exe+".new",Exe);
 var old=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ZimoPanelAgent","config.json");
 if(!File.Exists(old)){var packages=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Packages");if(Directory.Exists(packages))foreach(var package in Directory.GetDirectories(packages,"OpenAI.Codex_*")){var candidate=Path.Combine(package,"LocalCache","Local","ZimoPanelAgent","config.json");if(File.Exists(candidate)){old=candidate;break;}}}
 if(!File.Exists(Path.Combine(Data,"credentials.bin"))&&File.Exists(old)){var d=Json.Deserialize<Dictionary<string,object>>(File.ReadAllText(old));Save(new Config{Server=(string)d["server"],Node=(string)d["node_id"],Token=(string)d["token"]});}
 File.Copy(Exe,Path.Combine(Home,"Uninstall.exe"),true);Auto=startup;
 var menu=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"我的工作台采集器");Directory.CreateDirectory(menu);Shortcut(Path.Combine(menu,"我的工作台采集器.lnk"),Exe,"");Shortcut(Path.Combine(menu,"卸载.lnk"),Path.Combine(Home,"Uninstall.exe"),"--uninstall");
 using(var k=Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\ZimoWorkbenchAgent")){k.SetValue("DisplayName","我的工作台 · 电脑采集器");k.SetValue("DisplayVersion",Version);k.SetValue("Publisher","Zimo");k.SetValue("InstallLocation",Home);k.SetValue("DisplayIcon",Exe);k.SetValue("UninstallString","\""+Path.Combine(Home,"Uninstall.exe")+"\" --uninstall");k.SetValue("EstimatedSize",200,RegistryValueKind.DWord);k.SetValue("NoModify",1);}
 Process.Start(Exe,silent?"--background":"");if(!silent)MessageBox.Show("安装完成。可在开始菜单或托盘中打开设置。");}
 static void Uninstall(){if(MessageBox.Show("卸载采集器？本机加密凭据将删除，服务器历史保留。","卸载",MessageBoxButtons.OKCancel)!=DialogResult.OK)return;Auto=false;try{EventWaitHandle.OpenExisting(@"Local\ZimoWorkbenchAgentExit-"+Environment.UserName).Set();}catch{}Thread.Sleep(1000);
 foreach(string file in new[]{"credentials.bin","status.json","agent.log"})try{File.Delete(Path.Combine(Data,file));}catch{}
 var menu=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"我的工作台采集器");foreach(var n in new[]{"我的工作台采集器.lnk","卸载.lnk"})try{File.Delete(Path.Combine(menu,n));}catch{}try{Directory.Delete(menu);}catch{}
 Registry.CurrentUser.DeleteSubKeyTree(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\ZimoWorkbenchAgent",false);
 // Delete the fixed installation files after this uninstaller exits, without a visible shell.
 var script=Path.Combine(Path.GetTempPath(),"workbench-uninstall-"+Guid.NewGuid().ToString("N")+".ps1");File.WriteAllText(script,"Start-Sleep -Seconds 2\r\nRemove-Item -LiteralPath '"+Exe.Replace("'","''")+"','"+Path.Combine(Home,"Uninstall.exe").Replace("'","''")+"' -Force -ErrorAction SilentlyContinue\r\nRemove-Item -LiteralPath $PSCommandPath -Force",new UTF8Encoding(true));Process.Start(new ProcessStartInfo("powershell.exe","-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \""+script+"\""){UseShellExecute=false,CreateNoWindow=true});}
 public static Icon ProductIcon {get{using(var stream=typeof(App).Assembly.GetManifestResourceStream("ProductIcon")){return stream==null?SystemIcons.Application:(Icon)new Icon(stream).Clone();}}}
 public static Bitmap ProductLogo {get{using(var stream=typeof(App).Assembly.GetManifestResourceStream("ProductLogo")){using(var image=new Bitmap(stream))return new Bitmap(image);}}}
 public static void StopRunning(){
 var peers=new List<Process>();foreach(var process in Process.GetProcessesByName("WorkbenchAgent")){try{if(process.Id!=Process.GetCurrentProcess().Id&&string.Equals(Path.GetFullPath(process.MainModule.FileName),Path.GetFullPath(Exe),StringComparison.OrdinalIgnoreCase))peers.Add(process);else process.Dispose();}catch{process.Dispose();}}
 try{try{EventWaitHandle.OpenExisting(@"Local\ZimoWorkbenchAgentExit-"+Environment.UserName).Set();}catch{}foreach(var process in peers){if(!process.WaitForExit(15000))throw new IOException("采集器未退出，请从托盘退出后重试。");}}finally{foreach(var process in peers)process.Dispose();}}
 static void ConsoleSample(){Directory.CreateDirectory(Data);var m=new Metrics();m.Collect();Thread.Sleep(1100);File.WriteAllText(Path.Combine(Data,"sample.json"),Json.Serialize(m.Collect()));}
}

class Metrics {
 [StructLayout(LayoutKind.Sequential)]class Memory{public uint Length=(uint)Marshal.SizeOf(typeof(Memory));public uint Load;public ulong Total,Available,PageTotal,PageAvailable,VirtualTotal,VirtualAvailable,Extended;}
 [DllImport("kernel32.dll")]static extern bool GlobalMemoryStatusEx([In,Out]Memory m);
 [DllImport("kernel32.dll")]static extern ulong GetTickCount64();
 string os=Environment.OSVersion.ToString(),cpu=Environment.GetEnvironmentVariable("PROCESSOR_IDENTIFIER");DateTime previous=DateTime.UtcNow;Dictionary<string,long[]> networks=new Dictionary<string,long[]>();Dictionary<int,double> proc=new Dictionary<int,double>();public string Summary="";DateTime processUpdated=DateTime.MinValue;List<Proc> cachedProcesses=new List<Proc>();int processCount;
 public Metrics(){try{foreach(var o in Query("SELECT Caption FROM Win32_OperatingSystem"))os=Convert.ToString(o["Caption"]);foreach(var o in Query("SELECT Name FROM Win32_Processor"))cpu=Convert.ToString(o["Name"]);}catch{}}
 static List<Dictionary<string,object>> Query(string sql){var result=new List<Dictionary<string,object>>();using(var search=new ManagementObjectSearcher(sql))using(var collection=search.Get()){foreach(ManagementObject item in collection){using(item){var row=new Dictionary<string,object>();foreach(PropertyData property in item.Properties)row[property.Name]=property.Value;result.Add(row);}}}return result;}
 static double N(object o){return Math.Max(0,Convert.ToDouble(o));}
 public object Collect(){return Collect(true,true);} public object Collect(bool includeProcesses,bool includeAddresses){var now=DateTime.UtcNow;double elapsed=Math.Max(.1,(now-previous).TotalSeconds);var cores=new SortedDictionary<int,double>();foreach(var o in Query("SELECT Name,PercentProcessorTime FROM Win32_PerfFormattedData_PerfOS_Processor")){int n;if(int.TryParse((string)o["Name"],out n))cores[n]=Math.Min(100,N(o["PercentProcessorTime"]));}
 var mem=new Memory();if(!GlobalMemoryStatusEx(mem))throw new Exception("Memory sample failed");double swapTotal=0,swapUsed=0;try{foreach(var o in Query("SELECT AllocatedBaseSize,CurrentUsage FROM Win32_PageFileUsage")){swapTotal+=N(o["AllocatedBaseSize"])*1048576;swapUsed+=N(o["CurrentUsage"])*1048576;}}catch{}
 var ifaces=new List<object>();double tx=0,rx=0,totalTx=0,totalRx=0;foreach(var nic in NetworkInterface.GetAllNetworkInterfaces().Where(n=>n.NetworkInterfaceType!=NetworkInterfaceType.Loopback)){try{var n=nic.GetIPv4Statistics();long[] old;networks.TryGetValue(nic.Id,out old);double sent=old==null?0:Math.Max(0,(n.BytesSent-old[0])/elapsed),received=old==null?0:Math.Max(0,(n.BytesReceived-old[1])/elapsed);networks[nic.Id]=new[]{n.BytesSent,n.BytesReceived};tx+=sent;rx+=received;totalTx+=n.BytesSent;totalRx+=n.BytesReceived;ifaces.Add(new{name=nic.Name,addresses=includeAddresses?nic.GetIPProperties().UnicastAddresses.Select(a=>a.Address.ToString()).ToArray():new string[0],tx=sent,rx=received,total_tx=n.BytesSent,total_rx=n.BytesReceived});}catch{}}
 var io=new Dictionary<string,double[]>();try{foreach(var o in Query("SELECT Name,DiskReadBytesPersec,DiskWriteBytesPersec FROM Win32_PerfFormattedData_PerfDisk_LogicalDisk"))io[Convert.ToString(o["Name"])]=new[]{N(o["DiskReadBytesPersec"]),N(o["DiskWriteBytesPersec"])};}catch{}
 var disks=new List<object>();foreach(var d in DriveInfo.GetDrives().Where(d=>d.DriveType==DriveType.Fixed&&d.IsReady)){double[] v;if(!io.TryGetValue(d.Name.TrimEnd('\\'),out v))v=new double[]{0,0};disks.Add(new{mount=d.Name,device=d.Name,total=d.TotalSize,used=d.TotalSize-d.TotalFreeSpace,percent=Math.Round(100.0*(d.TotalSize-d.TotalFreeSpace)/d.TotalSize,1),io=new{r=v[0],w=v[1]}});}
 if(!includeProcesses){cachedProcesses.Clear();proc.Clear();processUpdated=DateTime.MinValue;processCount=0;}
 else if((now-processUpdated).TotalSeconds>=60){
  double processElapsed=processUpdated==DateTime.MinValue?elapsed:Math.Max(.1,(now-processUpdated).TotalSeconds);var rows=new List<Proc>();var fresh=new Dictionary<int,double>();
  foreach(var p in Process.GetProcesses()){using(p){try{if(p.Id==0)continue;double total=p.TotalProcessorTime.TotalSeconds,old;rows.Add(new Proc{pid=p.Id,name=p.ProcessName,cpu=proc.TryGetValue(p.Id,out old)?Math.Max(0,(total-old)/processElapsed*100):0,memory=p.WorkingSet64});fresh[p.Id]=total;}catch{}}}
  proc=fresh;processCount=rows.Count;cachedProcesses=rows.OrderByDescending(p=>p.cpu).ThenByDescending(p=>p.memory).Take(12).ToList();processUpdated=now;
 }
 var processes=cachedProcesses;int est=0,lsn=0;try{est=IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpConnections().Count(c=>c.State==TcpState.Established);lsn=IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpListeners().Length;}catch{}
 previous=now;double usage=cores.Count==0?0:Math.Round(cores.Values.Average(),1);Summary=string.Format("CPU {0:F1}%    内存 {1}%    ↓ {2:F0} KB/s",usage,mem.Load,rx/1024);
 return new{cpu=new{total=usage,percpu=cores.Values.ToArray()},mem=new{percent=(double)mem.Load,used=mem.Total-mem.Available,total=mem.Total,available=mem.Available},swap=new{percent=swapTotal==0?0:swapUsed/swapTotal*100,used=swapUsed,total=swapTotal},net=new{tx=tx,rx=rx,total_tx=totalTx,total_rx=totalRx,ifaces=ifaces,conns=new{est=est,lsn=lsn}},disks=disks,processes=processes.OrderByDescending(p=>p.cpu).ThenByDescending(p=>p.memory).Take(12).ToArray(),system=new{os=os,cpu_model=cpu,hostname=Environment.MachineName,kernel=Environment.OSVersion.VersionString,boot_time=now.AddMilliseconds(-(double)GetTickCount64()).ToString("o"),uptime=GetTickCount64()/1000,procs=processCount,cpu_cores=Environment.ProcessorCount,load=new double[0],server_time=now.ToString("o"),public_ip=""},sampled_at=DateTimeOffset.UtcNow.ToUnixTimeSeconds()};}
 class Proc{public int pid;public string name;public double cpu;public long memory;}
}
