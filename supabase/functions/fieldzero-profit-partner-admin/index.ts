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
 const email=String(b.email||"").trim().toLowerCase(),name=String(b.name||"").trim(),password=String(b.password||"");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200||name.length<2||name.length>80||password.length<12||password.length>72)return reply({error:"Enter valid name, email and a 12–72 character temporary password"},400);
 const {data:slot,error:slotErr}=await db.from("fz_profit_partners").select("user_id").eq("role_key",role).single();if(slotErr)throw slotErr;
 if(slot.user_id)return reply({error:"This role already has an account. Disable or unlink it before creating a replacement."},409);
 const {data:created,error:createErr}=await db.auth.admin.createUser({email,password,email_confirm:true,app_metadata:{fieldzero_role:"profit_partner"}});
 if(createErr||!created.user)return reply({error:createErr?.message||"Account creation failed"},400);
 const {data:linked,error:linkErr}=await db.from("fz_profit_partners").update({user_id:created.user.id,email,display_name:name,active:true}).eq("role_key",role).is("user_id",null).select("role_key").maybeSingle();
 if(linkErr||!linked){await db.auth.admin.deleteUser(created.user.id);return reply({error:"Account could not be assigned; try again"},409);}
 return reply({message:"Partner account created. Share the temporary password privately."});
 }catch(e){console.error("Partner account service failure",e instanceof Error?e.message:"error");return reply({error:"Account service could not complete the request"},500);}
});