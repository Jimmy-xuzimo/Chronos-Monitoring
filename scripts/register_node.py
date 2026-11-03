"""Register one outbound-only node without writing the login password to disk."""
import argparse,getpass,http.cookiejar,json,os,urllib.request
from pathlib import Path
from urllib.parse import urlsplit
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None

def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--kind',choices=['nas','windows','linux'],required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--format',choices=['json','env'],default='json');args=p.parse_args()
 target=args.output.resolve()
 if target.exists():p.error('Output must be a new private file; existing files are never overwritten.')
 if not target.parent.is_dir():p.error('Create the private output directory first.')
 server=input('HTTPS panel origin: ').strip().rstrip('/');u=urlsplit(server)
 if u.scheme!='https' or not u.hostname or u.username or u.password or u.path or u.query or u.fragment:raise SystemExit('Use an HTTPS origin without credentials or a path.')
 opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()),NoRedirect())
 def call(path,data=None,csrf=None):
  request=urllib.request.Request(server+'/api/'+path,data=json.dumps(data).encode() if data is not None else None,headers={'Content-Type':'application/json',**({'X-CSRF-Token':csrf} if csrf else {})})
  with opener.open(request,timeout=15) as response:return json.load(response)
 session=call('session');auth=call('login',{'username':input('Username [admin]: ').strip() or 'admin','password':getpass.getpass('Password: ')},session['csrf'])
 try:
  node=call('agents',{'name':input('Device name: ').strip() or args.kind.upper(),'kind':args.kind},auth['csrf'])
  body='PANEL_SERVER='+json.dumps(server)+'\nPANEL_AGENT_TOKEN='+json.dumps(node['token'])+'\nNAS_VOLUME="/vol1"\n' if args.format=='env' else json.dumps({'server':server,'node_id':node['id'],'token':node['token']},indent=2)+'\n'
  descriptor=os.open(target,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
  with os.fdopen(descriptor,'w',encoding='utf-8') as f:f.write(body)
  print('Node registered; private credentials saved to:',target)
  print('No password or token was printed. Keep this file out of Git and backups intended for sharing.')
 finally:
  try:call('logout',{},auth['csrf'])
  except Exception:pass
if __name__=='__main__':main()
