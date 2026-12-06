import {createClient} from "npm:@supabase/supabase-js@2.49.8";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"POST required"},405);
 try{
 const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];if(!token)return reply({error:"Sign in required"},401);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!url||!key)return reply({error:"Account service unavailable"},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authErr}=await db.auth.getUser(token);if(authErr||!user)return reply({error:"Session expired"},401);
 const {data:owner,error:ownerErr}=await db.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();if(ownerErr)throw ownerErr;if(!owner)return reply({error:"Owner access required"},403);
 const b=await req.json();const role=String(b.role||"");
 if(!["landowner","manager"].includes(role))return reply({error:"Choose a partner role"},400);
 const action=String(b.action||"create");
 const password=String(b.password||"");
 if(password.length<12||password.length>72)return reply({error:"Choose a password of 12–72 characters."},400);
 const {data:slot,error:slotErr}=await db.from("fz_profit_partners").select("user_id,mobile").eq("role_key",role).single();if(slotErr)throw slotErr;
 if(action==="reset_password"){
  if(!slot.user_id)return reply({error:"Create the partner account first."},400);
  const {data:account,error:accountErr}=await db.auth.admin.getUserById(slot.user_id);
  if(accountErr||account.user?.app_metadata?.fieldzero_role!=="profit_partner")return reply({error:"This account cannot be reset here."},403);
  const {data:ownerCheck,error:checkErr}=await db.from("admin_users").select("user_id").eq("user_id",slot.user_id).maybeSingle();
  if(checkErr)throw checkErr;if(ownerCheck)return reply({error:"Owner accounts cannot be reset here."},403);
  const {error:resetErr}=await db.auth.admin.updateUserById(slot.user_id,{password});
  if(resetErr)return reply({error:"Password reset failed. Try again."},400);
  return reply({message:"Partner password updated. Share the new password privately."});
 }
 if(action!=="create")return reply({error:"Unknown account action."},400);
 const raw=String(b.mobile||"").trim().replace(/[\s()-]/g,"");
 const mobile=/^07\d{8}$/.test(raw)?"+94"+raw.slice(1):/^947\d{8}$/.test(raw)?"+"+raw:raw;
 const name=String(b.name||"").trim()||(role==="landowner"?"Landowner":"Manager");
 const legacyEmail=String(b.email||"").trim().toLowerCase();
 if(name.length<2||name.length>80)return reply({error:"Enter a valid name."},400);
 if(!/^\+947\d{8}$/.test(mobile)&&!(mobile===""&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(legacyEmail)))return reply({error:"Enter a Sri Lankan mobile number, e.g. 07XXXXXXXX."},400);
 if(slot.user_id)return reply({error:"This role already has an account. Use Reset password if needed."},409);
 // A deterministic, non-deliverable internal sign-in identifier: no real email or SMS required.
 const digest=mobile?Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("fieldzero-partner-v1:"+mobile)))).map(n=>n.toString(16).padStart(2,"0")).join("").slice(0,48):"";
 const email=mobile?digest+"@fieldzero-partner.invalid":legacyEmail;
 const {data:created,error:createErr}=await db.auth.admin.createUser({email,password,email_confirm:true,app_metadata:{fieldzero_role:"profit_partner"}});
 if(createErr||!created.user)return reply({error:createErr?.message||"Account creation failed"},400);
 const {data:linked,error:linkErr}=await db.from("fz_profit_partners").update({user_id:created.user.id,mobile:mobile||null,email:mobile?null:legacyEmail,display_name:name,active:true}).eq("role_key",role).is("user_id",null).select("role_key").maybeSingle();
 if(linkErr||!linked){await db.auth.admin.deleteUser(created.user.id);return reply({error:"Number already assigned or account could not be linked."},409);}
 return reply({message:"Partner account created. Share the login number and password privately."});
 }catch(e){console.error("Partner account service failure",e instanceof Error?e.message:"error");return reply({error:"Account service could not complete the request"},500);}
});