import 'server-only'
import { randomBytes, randomUUID } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'
import { SECTION_DEFS, SECTION_TYPES, defaultSectionConfig, defaultSectionContent, normalizeRiddleAnswer, presetTheme, riddleMatches, sanitizeTheme, templateById, type ExperienceStatus, type FilmTransition, type GiftTheme, type MediaKind, type MusicTransition, type MusicType, type SectionConfig, type SectionContent, type SectionType } from '@/lib/gift-content'
import type { Wish } from '@/lib/content'

const db = () => createAdminClient()
const STORAGE_BUCKET = 'everlight-media'
const storagePath = (filename: string) => `gift-media/${filename.split('/').pop()}`
const now = () => new Date().toISOString()
const id = () => randomUUID()
const token = () => randomBytes(18).toString('base64url')
const parse = <T,>(v: unknown, fallback: T): T => {
  if (v == null) return fallback
  if (typeof v === 'object') return v as T
  try { return JSON.parse(String(v)) as T } catch { return fallback }
}
const bool = (v: unknown) => v === true || v === 1
const err = (e: unknown): never => { throw e }

export type GiftExperienceRecord = { id:string; recipientName:string; preferredName:string; occasion:string; relationship:string; giftTitle:string; description:string; recipientEmail:string; senderName:string; slug:string; accessToken:string; accessPinHash:string|null; template:string; status:ExperienceStatus; theme:GiftTheme; vars:{new_year_goal?:string}; createdAt:string; updatedAt:string; publishedAt:string|null }
export type GiftExperienceCard = GiftExperienceRecord & { photoCount:number; videoCount:number; audioCount:number; visits:number; coverUrl:string|null; sectionCount:number }
export type GiftMediaRecord = { id:string; experienceId:string; filename:string; url:string; kind:MediaKind; mime:string; size:number; originalName:string; caption:string; description:string; position:number; isCover:boolean; createdAt:string }
export type GiftSectionRecord = { id:string; experienceId:string; type:SectionType; title:string; content:SectionContent; config:SectionConfig; position:number; active:boolean; createdAt:string; updatedAt:string }
export type GiftQuestionRecord = { id:string; experienceId:string; kind:'quiz'|'riddle'; prompt:string; options:string[]; correctIndex:number; correctAnswer:string; note:string; position:number; active:boolean }
export type GiftMusicRecord = { type:MusicType; url:string; title:string; volume:number; startAt:number; fadeIn:number; fadeOut:number; transition:MusicTransition }
export type GiftProgress = { quizBest:{score:number;total:number}|null; filmDone:boolean; completed:boolean }
export type GiftVisitorRecord = { id:string; experienceId:string; visitorId:string; name:string; quizScore:number|null; quizTotal:number|null; progress:GiftProgress; createdAt:string; lastSeenAt:string }
export type GiftResponseRecord = { id:string; visitorId:string; visitorName:string; questionId:string; prompt:string; response:string; isCorrect:boolean; createdAt:string }
export type GiftStats = { visits:number; opened:number; quizCompleted:number; filmWatched:number; completed:number; responses:number; wishesPending:number; wishesApproved:number; lastVisitAt:string|null; visitors:GiftVisitorRecord[]; recentResponses:GiftResponseRecord[] }
export type GiftDetailRecord = { experience:GiftExperienceRecord; sections:GiftSectionRecord[]; media:GiftMediaRecord[]; music:GiftMusicRecord[]; questions:GiftQuestionRecord[]; approvedWishes:Wish[] }

export function slugifyName(name:string):string {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,24)||'gift'
}

async function uniqueSlug(name:string):Promise<string> {
  const base=slugifyName(name)
  for(let i=0;i<12;i++){
    const candidate=`${base}-${randomBytes(i<8?4:6).toString('hex')}`
    const {data,error}=await db().from('experiences').select('id').eq('slug',candidate).maybeSingle()
    if(error) throw error
    if(!data)return candidate
  }
  return `${base}-${randomBytes(8).toString('hex')}`
}

type E={id:string;recipient_name:string;preferred_name:string;occasion:string;relationship:string;gift_title:string;description:string;recipient_email:string;sender_name:string;slug:string;access_token:string;access_pin_hash:string|null;template:string;status:string;theme:unknown;vars:unknown;created_at:string;updated_at:string;published_at:string|null}

function mapE(r:E):GiftExperienceRecord {
  const v=parse<Record<string,unknown>>(r.vars,{})
  return {id:r.id,recipientName:r.recipient_name,preferredName:r.preferred_name,occasion:r.occasion,relationship:r.relationship,giftTitle:r.gift_title,description:r.description,recipientEmail:r.recipient_email,senderName:r.sender_name,slug:r.slug,accessToken:r.access_token,accessPinHash:r.access_pin_hash,template:r.template,status:(['draft','published','archived'].includes(r.status)?r.status:'draft') as ExperienceStatus,theme:sanitizeTheme(parse(r.theme,{})),vars:{new_year_goal:typeof v.new_year_goal==='string'?v.new_year_goal:undefined},createdAt:r.created_at,updatedAt:r.updated_at,publishedAt:r.published_at}
}

export async function getGiftExperience(giftId:string):Promise<GiftExperienceRecord|null>{
  const {data,error}=await db().from('experiences').select('*').eq('id',giftId).maybeSingle()
  if(error)throw error
  return data?mapE(data as E):null
}

export async function getGiftExperienceBySlug(slug:string):Promise<GiftExperienceRecord|null>{
  const {data,error}=await db().from('experiences').select('*').eq('slug',slug).maybeSingle()
  if(error)throw error
  return data?mapE(data as E):null
}

export async function listGiftExperiences(filter:{status?:ExperienceStatus;occasion?:string;q?:string}={}):Promise<GiftExperienceCard[]>{
  let q=db().from('experiences').select('*').order('updated_at',{ascending:false})
  if(filter.status)q=q.eq('status',filter.status)
  if(filter.occasion)q=q.eq('occasion',filter.occasion)
  if(filter.q?.trim()){
    const t=filter.q.trim().slice(0,80).replace(/[,%()]/g,'')
    q=q.or(`recipient_name.ilike.%${t}%,gift_title.ilike.%${t}%,occasion.ilike.%${t}%,relationship.ilike.%${t}%`)
  }
  const {data,error}=await q
  if(error)throw error
  return Promise.all((data??[]).map(async(r:E)=>{
    const [m,v,s]=await Promise.all([
      db().from('experience_media').select('kind,url,is_cover,position').eq('experience_id',r.id),
      db().from('experience_visitors').select('id',{count:'exact',head:true}).eq('experience_id',r.id),
      db().from('experience_sections').select('id',{count:'exact',head:true}).eq('experience_id',r.id)
    ])
    if(m.error)throw m.error
    if(v.error)throw v.error
    if(s.error)throw s.error
    const rows=m.data??[]
    const cover=rows.find(x=>bool(x.is_cover))??rows.filter(x=>x.kind==='image').sort((a,b)=>a.position-b.position)[0]
    return {...mapE(r),photoCount:rows.filter(x=>x.kind==='image').length,videoCount:rows.filter(x=>x.kind==='video').length,audioCount:rows.filter(x=>x.kind==='audio').length,visits:v.count??0,sectionCount:s.count??0,coverUrl:cover?.url??null}
  }))
}

export async function getGiftStudioSummary(){
  const {data,error}=await db().from('experiences').select('status')
  if(error)throw error
  const a=data??[]
  return {total:a.length,draft:a.filter(x=>x.status==='draft').length,published:a.filter(x=>x.status==='published').length,archived:a.filter(x=>x.status==='archived').length}
}

export type CreateGiftInput={recipientName:string;preferredName?:string;occasion:string;relationship?:string;giftTitle:string;description?:string;recipientEmail?:string;senderName?:string;newYearGoal?:string;template:string}

export async function createGiftExperience(input:CreateGiftInput):Promise<GiftExperienceRecord>{
  const t=templateById(input.template),giftId=id(),stamp=now(),slug=await uniqueSlug(input.preferredName||input.recipientName),preferred=(input.preferredName||'').trim()||input.recipientName.trim().split(/\s+/)[0]||input.recipientName.trim()
  const {error}=await db().from('experiences').insert({id:giftId,recipient_name:input.recipientName.trim(),preferred_name:preferred,occasion:input.occasion.trim()||t.occasion,relationship:(input.relationship||'').trim(),gift_title:input.giftTitle.trim(),description:(input.description||'').trim(),recipient_email:(input.recipientEmail||'').trim(),sender_name:(input.senderName||'').trim(),slug,access_token:token(),template:t.id,status:'draft',theme:presetTheme(t.theme),vars:{new_year_goal:(input.newYearGoal||'').trim()},created_at:stamp,updated_at:stamp})
  if(error)throw error
  try{
    const sections=t.sections.map((x,i)=>({id:id(),experience_id:giftId,section_type:x.type,title:x.title||SECTION_DEFS[x.type].defaultTitle,content:{...defaultSectionContent(x.type),...(x.content??{})},config:{...defaultSectionConfig(x.type),...(x.config??{})},position:i,is_active:true,created_at:stamp,updated_at:stamp}))
    const questions=t.questions.map((x,i)=>({id:id(),experience_id:giftId,kind:x.kind,prompt:x.prompt,options:x.options??[],correct_index:x.correctIndex??0,correct_answer:x.correctAnswer??'',note:x.note??'',position:i,active:true,created_at:stamp,updated_at:stamp}))
    if(sections.length){const z=await db().from('experience_sections').insert(sections);if(z.error)throw z.error}
    if(questions.length){const z=await db().from('experience_questions').insert(questions);if(z.error)throw z.error}
  }catch(e){
    await db().from('experiences').delete().eq('id',giftId)
    throw e
  }
  const result=await getGiftExperience(giftId)
  if(!result)throw new Error('EXPERIENCE_CREATE_FAILED')
  return result
}

export type UpdateGiftInput=Partial<{recipientName:string;preferredName:string;occasion:string;relationship:string;giftTitle:string;description:string;recipientEmail:string;senderName:string;newYearGoal:string}>

export async function updateGiftExperience(giftId:string,p:UpdateGiftInput){
  const c=await getGiftExperience(giftId)
  if(!c)return null
  const {error}=await db().from('experiences').update({recipient_name:p.recipientName??c.recipientName,preferred_name:p.preferredName??c.preferredName,occasion:p.occasion??c.occasion,relationship:p.relationship??c.relationship,gift_title:p.giftTitle??c.giftTitle,description:p.description??c.description,recipient_email:p.recipientEmail??c.recipientEmail,sender_name:p.senderName??c.senderName,vars:{...c.vars,new_year_goal:p.newYearGoal??c.vars.new_year_goal??''},updated_at:now()}).eq('id',giftId)
  if(error)throw error
  return getGiftExperience(giftId)
}

export async function setGiftStatus(giftId:string,status:ExperienceStatus){
  const c=await getGiftExperience(giftId)
  if(!c)return null
  const {error}=await db().from('experiences').update({status,published_at:status==='published'?(c.publishedAt??now()):c.publishedAt,updated_at:now()}).eq('id',giftId)
  if(error)throw error
  return getGiftExperience(giftId)
}

export async function rotateGiftSlug(giftId:string){
  const c=await getGiftExperience(giftId)
  if(!c)return null
  const {error}=await db().from('experiences').update({slug:await uniqueSlug(c.preferredName||c.recipientName),access_token:token(),updated_at:now()}).eq('id',giftId)
  if(error)throw error
  return getGiftExperience(giftId)
}

export async function setGiftPinHash(giftId:string,hash:string|null){
  const {data,error}=await db().from('experiences').update({access_pin_hash:hash,updated_at:now()}).eq('id',giftId).select('id')
  if(error)throw error
  return !!data?.length
}

export async function updateGiftTheme(giftId:string,theme:GiftTheme){
  const {data,error}=await db().from('experiences').update({theme:sanitizeTheme(theme),updated_at:now()}).eq('id',giftId).select('*').maybeSingle()
  if(error)throw error
  return data?mapE(data as E):null
}

/* Media */
type M={id:string;experience_id:string;filename:string;url:string;kind:string;mime:string;size:number;original_name:string;caption:string;description:string;position:number;is_cover:boolean;created_at:string}

function mapM(r:M):GiftMediaRecord{
  return {id:r.id,experienceId:r.experience_id,filename:r.filename,url:r.url,kind:(['image','video','audio'].includes(r.kind)?r.kind:'image') as MediaKind,mime:r.mime,size:Number(r.size),originalName:r.original_name,caption:r.caption,description:r.description,position:Number(r.position),isCover:bool(r.is_cover),createdAt:r.created_at}
}

export async function listGiftMedia(giftId:string){
  const {data,error}=await db().from('experience_media').select('*').eq('experience_id',giftId).order('position').order('created_at')
  if(error)throw error
  return (data??[]).map(x=>mapM(x as M))
}

export async function getGiftMedia(giftId:string,mediaId:string){
  const {data,error}=await db().from('experience_media').select('*').eq('experience_id',giftId).eq('id',mediaId).maybeSingle()
  if(error)throw error
  return data?mapM(data as M):null
}

export async function getGiftMediaByFilename(giftId:string,filename:string){
  const {data,error}=await db().from('experience_media').select('*').eq('experience_id',giftId).eq('filename',filename).maybeSingle()
  if(error)throw error
  return data?mapM(data as M):null
}

export async function addGiftMedia(input:Omit<GiftMediaRecord,'id'|'experienceId'|'position'|'isCover'|'createdAt'|'url'>&{experienceId:string;url?:string}){
  const items=await listGiftMedia(input.experienceId),stamp=now(),position=items.reduce((n,x)=>Math.max(n,x.position),-1)+1,isCover=input.kind==='image'&&!items.some(x=>x.isCover),url=input.url??`/api/gift-media/${input.experienceId}/${input.filename}`
  const row={id:id(),experience_id:input.experienceId,filename:input.filename,url,kind:input.kind,mime:input.mime,size:input.size,original_name:input.originalName,caption:input.caption,description:input.description,position,is_cover:isCover,created_at:stamp}
  const {error}=await db().from('experience_media').insert(row)
  if(error)throw error
  await db().from('experiences').update({updated_at:stamp}).eq('id',input.experienceId)
  return mapM(row)
}

export async function updateGiftMedia(giftId:string,mediaId:string,p:{caption?:string;description?:string}){
  const c=await getGiftMedia(giftId,mediaId)
  if(!c)return null
  const {error}=await db().from('experience_media').update({caption:p.caption??c.caption,description:p.description??c.description}).eq('experience_id',giftId).eq('id',mediaId)
  if(error)throw error
  await db().from('experiences').update({updated_at:now()}).eq('id',giftId)
  return getGiftMedia(giftId,mediaId)
}

export async function deleteGiftMediaRecord(giftId:string,mediaId:string){
  const item=await getGiftMedia(giftId,mediaId)
  if(!item)return null
  const client=db()
  const {error:storageError}=await client.storage.from(STORAGE_BUCKET).remove([storagePath(item.filename)])
  if(storageError)throw storageError
  const {error}=await client.from('experience_media').delete().eq('experience_id',giftId).eq('id',mediaId)
  if(error)throw error
  if(item.isCover){
    const next=(await listGiftMedia(giftId)).find(x=>x.kind==='image')
    if(next){
      const result=await client.from('experience_media').update({is_cover:true}).eq('id',next.id).eq('experience_id',giftId)
      if(result.error)throw result.error
    }
  }
  const updated=await client.from('experiences').update({updated_at:now()}).eq('id',giftId)
  if(updated.error)throw updated.error
  return item
}

export async function reorderGiftMedia(giftId:string,ordered:string[]){
  const owned=new Set((await listGiftMedia(giftId)).map(x=>x.id)),ids=ordered.filter(x=>owned.has(x))
  if(!ids.length)return false
  for(let i=0;i<ids.length;i++){
    const {error}=await db().from('experience_media').update({position:i}).eq('id',ids[i]).eq('experience_id',giftId)
    if(error)throw error
  }
  await db().from('experiences').update({updated_at:now()}).eq('id',giftId)
  return true
}

export async function setGiftCover(giftId:string,mediaId:string|null){
  if(mediaId){
    const m=await getGiftMedia(giftId,mediaId)
    if(!m||m.kind!=='image')return false
  }
  const {error}=await db().from('experience_media').update({is_cover:false}).eq('experience_id',giftId)
  if(error)throw error
  if(mediaId){
    const x=await db().from('experience_media').update({is_cover:true}).eq('experience_id',giftId).eq('id',mediaId)
    if(x.error)throw x.error
  }
  await db().from('experiences').update({updated_at:now()}).eq('id',giftId)
  return true
}

/* Sections */
type S={id:string;experience_id:string;section_type:string;title:string;content:unknown;config:unknown;position:number;is_active:boolean;created_at:string;updated_at:string}

function mapS(r:S):GiftSectionRecord{
  const type=(SECTION_TYPES as readonly string[]).includes(r.section_type)?r.section_type as SectionType:'letter'
  return {id:r.id,experienceId:r.experience_id,type,title:r.title,content:parse(r.content,{}),config:parse(r.config,{}),position:Number(r.position),active:bool(r.is_active),createdAt:r.created_at,updatedAt:r.updated_at}
}

export async function listGiftSections(giftId:string){
  const {data,error}=await db().from('experience_sections').select('*').eq('experience_id',giftId).order('position').order('created_at')
  if(error)throw error
  return (data??[]).map(x=>mapS(x as S))
}

export async function getGiftSection(giftId:string,sectionId:string){
  const {data,error}=await db().from('experience_sections').select('*').eq('experience_id',giftId).eq('id',sectionId).maybeSingle()
  if(error)throw error
  return data?mapS(data as S):null
}

export async function createGiftSection(giftId:string,type:SectionType){
  const list=await listGiftSections(giftId),stamp=now(),d=SECTION_DEFS[type],row={id:id(),experience_id:giftId,section_type:type,title:d.defaultTitle,content:defaultSectionContent(type),config:defaultSectionConfig(type),position:list.length,is_active:true,created_at:stamp,updated_at:stamp}
  const {error}=await db().from('experience_sections').insert(row)
  if(error)throw error
  await db().from('experiences').update({updated_at:stamp}).eq('id',giftId)
  return mapS(row)
}

export async function updateGiftSection(giftId:string,sectionId:string,p:{title?:string;content?:SectionContent;config?:SectionConfig;active?:boolean}){
  const c=await getGiftSection(giftId,sectionId)
  if(!c)return null
  const stamp=now(),{error}=await db().from('experience_sections').update({title:p.title??c.title,content:p.content??c.content,config:p.config??c.config,is_active:p.active??c.active,updated_at:stamp}).eq('experience_id',giftId).eq('id',sectionId)
  if(error)throw error
  await db().from('experiences').update({updated_at:stamp}).eq('id',giftId)
  return getGiftSection(giftId,sectionId)
}

export async function duplicateGiftSection(giftId:string,sectionId:string){
  const c=await getGiftSection(giftId,sectionId)
  if(!c)return null
  const rows=await listGiftSections(giftId),stamp=now(),r={id:id(),experience_id:giftId,section_type:c.type,title:`${c.title} (copy)`.slice(0,80),content:c.content,config:c.config,position:rows.length,is_active:c.active,created_at:stamp,updated_at:stamp}
  const {error}=await db().from('experience_sections').insert(r)
  if(error)throw error
  await db().from('experiences').update({updated_at:stamp}).eq('id',giftId)
  return mapS(r)
}

export async function deleteGiftSection(giftId:string,sectionId:string){
  const {data,error}=await db().from('experience_sections').delete().eq('experience_id',giftId).eq('id',sectionId).select('id')
  if(error)throw error
  if(data?.length)await db().from('experiences').update({updated_at:now()}).eq('id',giftId)
  return !!data?.length
}

export async function reorderGiftSections(giftId:string,ordered:string[]){
  const owned=new Set((await listGiftSections(giftId)).map(x=>x.id)),ids=ordered.filter(x=>owned.has(x))
  if(!ids.length)return false
  for(let i=0;i<ids.length;i++){
    const {error}=await db().from('experience_sections').update({position:i}).eq('id',ids[i]).eq('experience_id',giftId)
    if(error)throw error
  }
  await db().from('experiences').update({updated_at:now()}).eq('id',giftId)
  return true
}

export async function moveGiftSection(giftId:string,sectionId:string,direction:'up'|'down'){
  const a=await listGiftSections(giftId),i=a.findIndex(x=>x.id===sectionId),j=direction==='up'?i-1:i+1
  if(i<0||j<0||j>=a.length)return false
  const ids=a.map(x=>x.id)
  ;[ids[i],ids[j]]=[ids[j],ids[i]]
  return reorderGiftSections(giftId,ids)
}

export async function ensureGiftSection(giftId:string,type:SectionType){
  return (await listGiftSections(giftId)).find(x=>x.type===type)??createGiftSection(giftId,type)
}

/* Music */
type Mu={music_type:string;url:string;title:string;config:unknown}

function mapMu(r:Mu):GiftMusicRecord{
  const c=parse<Record<string,unknown>>(r.config,{}),clamp=(v:unknown,d:number,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):d
  return {type:(['memory','background'].includes(r.music_type)?r.music_type:'welcome') as MusicType,url:r.url,title:r.title,volume:clamp(c.volume,.8,0,1),startAt:clamp(c.startAt,0,0,600),fadeIn:clamp(c.fadeIn,1.2,0,10),fadeOut:clamp(c.fadeOut,1,0,10),transition:c.transition==='cut'?'cut':'crossfade'}
}

export async function listGiftMusic(giftId:string){
  const {data,error}=await db().from('experience_music').select('*').eq('experience_id',giftId).order('music_type')
  if(error)throw error
  return (data??[]).map(x=>mapMu(x as Mu)).filter(x=>x.url)
}

export async function saveGiftMusic(giftId:string,rows:GiftMusicRecord[]){
  for(const t of rows){
    if(!t.url){
      const {error}=await db().from('experience_music').delete().eq('experience_id',giftId).eq('music_type',t.type)
      if(error)throw error
      continue
    }
    const {error}=await db().from('experience_music').upsert({id:id(),experience_id:giftId,music_type:t.type,url:t.url,title:t.title.slice(0,120),config:{volume:t.volume,startAt:t.startAt,fadeIn:t.fadeIn,fadeOut:t.fadeOut,transition:t.transition},updated_at:now()},{onConflict:'experience_id,music_type'})
    if(error)throw error
  }
  await db().from('experiences').update({updated_at:now()}).eq('id',giftId)
  return listGiftMusic(giftId)
}

/* Questions */
type Q={id:string;experience_id:string;kind:string;prompt:string;options:unknown;correct_index:number;correct_answer:string;note:string;position:number;active:boolean}

function mapQ(r:Q):GiftQuestionRecord{
  const o=parse<unknown>(r.options,[])
  return {id:r.id,experienceId:r.experience_id,kind:r.kind==='riddle'?'riddle':'quiz',prompt:r.prompt,options:Array.isArray(o)?o.map(String):[],correctIndex:Number(r.correct_index),correctAnswer:r.correct_answer,note:r.note,position:Number(r.position),active:bool(r.active)}
}

export async function listGiftQuestions(giftId:string,kind?:'quiz'|'riddle'){
  let q=db().from('experience_questions').select('*').eq('experience_id',giftId).order('position').order('created_at')
  if(kind)q=q.eq('kind',kind)
  const {data,error}=await q
  if(error)throw error
  return (data??[]).map(x=>mapQ(x as Q))
}

export async function getGiftQuestion(giftId:string,questionId:string){
  const {data,error}=await db().from('experience_questions').select('*').eq('experience_id',giftId).eq('id',questionId).maybeSingle()
  if(error)throw error
  return data?mapQ(data as Q):null
}

export type GiftQuestionInput={kind:'quiz'|'riddle';prompt:string;options:string[];correctIndex:number;correctAnswer:string;note:string;active:boolean}

export async function createGiftQuestion(giftId:string,input:GiftQuestionInput){
  const a=await listGiftQuestions(giftId),stamp=now(),r={id:id(),experience_id:giftId,kind:input.kind,prompt:input.prompt,options:input.options,correct_index:input.correctIndex,correct_answer:input.correctAnswer,note:input.note,position:a.length,active:input.active,created_at:stamp,updated_at:stamp}
  const {error}=await db().from('experience_questions').insert(r)
  if(error)throw error
  await db().from('experiences').update({updated_at:stamp}).eq('id',giftId)
  return mapQ(r)
}

export async function updateGiftQuestion(giftId:string,questionId:string,input:GiftQuestionInput){
  const {data,error}=await db().from('experience_questions').update({kind:input.kind,prompt:input.prompt,options:input.options,correct_index:input.correctIndex,correct_answer:input.correctAnswer,note:input.note,active:input.active,updated_at:now()}).eq('experience_id',giftId).eq('id',questionId).select('*').maybeSingle()
  if(error)throw error
  if(!data)return null
  await db().from('experiences').update({updated_at:now()}).eq('id',giftId)
  return mapQ(data as Q)
}

export async function deleteGiftQuestion(giftId:string,questionId:string){
  const {data,error}=await db().from('experience_questions').delete().eq('experience_id',giftId).eq('id',questionId).select('id')
  if(error)throw error
  if(!data?.length)return false
  const x=await db().from('experience_responses').delete().eq('experience_id',giftId).eq('question_id',questionId)
  if(x.error)throw x.error
  await db().from('experiences').update({updated_at:now()}).eq('id',giftId)
  return true
}

export async function reorderGiftQuestions(giftId:string,ordered:string[]){
  const owned=new Set((await listGiftQuestions(giftId)).map(x=>x.id)),ids=ordered.filter(x=>owned.has(x))
  if(!ids.length)return false
  for(let i=0;i<ids.length;i++){
    const {error}=await db().from('experience_questions').update({position:i}).eq('id',ids[i]).eq('experience_id',giftId)
    if(error)throw error
  }
  await db().from('experiences').update({updated_at:now()}).eq('id',giftId)
  return true
}

export async function moveGiftQuestion(giftId:string,questionId:string,direction:'up'|'down'){
  const a=await listGiftQuestions(giftId),i=a.findIndex(x=>x.id===questionId),j=direction==='up'?i-1:i+1
  if(i<0||j<0||j>=a.length)return false
  const ids=a.map(x=>x.id)
  ;[ids[i],ids[j]]=[ids[j],ids[i]]
  return reorderGiftQuestions(giftId,ids)
}

/* Visitors, responses, wishes and analytics */
type V={id:string;experience_id:string;visitor_id:string;visitor_name:string;quiz_score:number|null;quiz_total:number|null;progress:unknown;created_at:string;last_seen_at:string}

function mapP(raw:unknown):GiftProgress{
  const p=parse<Record<string,unknown>>(raw,{}),b=p.quizBest as {score?:unknown;total?:unknown}|null
  return {quizBest:b&&typeof b.score==='number'&&typeof b.total==='number'&&b.total>0?{score:b.score,total:b.total}:null,filmDone:!!p.filmDone,completed:!!p.completed}
}

function mapV(r:V):GiftVisitorRecord{
  return {id:r.id,experienceId:r.experience_id,visitorId:r.visitor_id,name:r.visitor_name,quizScore:r.quiz_score===null?null:Number(r.quiz_score),quizTotal:r.quiz_total===null?null:Number(r.quiz_total),progress:mapP(r.progress),createdAt:r.created_at,lastSeenAt:r.last_seen_at}
}

export async function listGiftVisitors(giftId:string,limit=200){
  const {data,error}=await db().from('experience_visitors').select('*').eq('experience_id',giftId).order('last_seen_at',{ascending:false}).limit(limit)
  if(error)throw error
  return (data??[]).map(x=>mapV(x as V))
}

export async function getGiftVisitor(giftId:string,visitorId:string){
  const {data,error}=await db().from('experience_visitors').select('*').eq('experience_id',giftId).eq('visitor_id',visitorId).maybeSingle()
  if(error)throw error
  return data?mapV(data as V):null
}

export async function beginGiftVisit(giftId:string,visitorId:string,name:string){
  const client=db()
  const stamp=now()
  const existing=await getGiftVisitor(giftId,visitorId)
  if(existing){
    const {data,error}=await client.from('experience_visitors')
      .update({visitor_name:name,last_seen_at:stamp})
      .eq('id',existing.id)
      .select('*')
      .single()
    if(error)throw error
    return mapV(data as V)
  }
  const row={id:id(),experience_id:giftId,visitor_id:visitorId,visitor_name:name,quiz_score:null,quiz_total:null,progress:{},created_at:stamp,last_seen_at:stamp}
  const {data,error}=await client.from('experience_visitors').insert(row).select('*').single()
  if(error){
    // A concurrent first visit may have inserted the unique visitor row first.
    const raced=await getGiftVisitor(giftId,visitorId)
    if(!raced)throw error
    const updated=await client.from('experience_visitors').update({visitor_name:name,last_seen_at:stamp}).eq('id',raced.id).select('*').single()
    if(updated.error)throw updated.error
    return mapV(updated.data as V)
  }
  return mapV(data as V)
}

async function touchVisitor(giftId:string,visitorId:string,mutate:(v:GiftVisitorRecord)=>{progress:GiftProgress;quizScore?:number|null;quizTotal?:number|null}){
  const c=await getGiftVisitor(giftId,visitorId)
  if(!c)return null
  const n=mutate(c),{data,error}=await db().from('experience_visitors').update({quiz_score:n.quizScore!==undefined?n.quizScore:c.quizScore,quiz_total:n.quizTotal!==undefined?n.quizTotal:c.quizTotal,progress:n.progress,last_seen_at:now()}).eq('id',c.id).select('*').single()
  if(error)throw error
  return mapV(data as V)
}

export async function recordGiftQuiz(giftId:string,visitorId:string,score:number,total:number){
  return touchVisitor(giftId,visitorId,v=>{
    const p=v.progress.quizBest,better=!p||total<=0||score/total>=p.score/p.total
    return {progress:{...v.progress,quizBest:better?{score,total}:p},quizScore:better?score:v.quizScore,quizTotal:better?total:v.quizTotal}
  })
}

export async function recordGiftMilestone(giftId:string,visitorId:string,m:'film'|'completed'){
  return touchVisitor(giftId,visitorId,v=>({progress:{...v.progress,filmDone:m==='film'||v.progress.filmDone,completed:m==='completed'||v.progress.completed}}))
}

export async function recordGiftResponse(giftId:string,visitorId:string,questionId:string,response:string,isCorrect:boolean){
  const [q,v]=await Promise.all([getGiftQuestion(giftId,questionId),getGiftVisitor(giftId,visitorId)])
  if(!q||!v)return null
  const stamp=now(),r={id:id(),experience_id:giftId,visitor_id:visitorId,question_id:questionId,response,is_correct:isCorrect,created_at:stamp}
  const {error}=await db().from('experience_responses').insert(r)
  if(error)throw error
  await db().from('experience_visitors').update({last_seen_at:stamp}).eq('id',v.id)
  return {id:r.id,visitorId,visitorName:v.name,questionId,prompt:q.prompt,response,isCorrect,createdAt:stamp}
}

type R={id:string;visitor_id:string;question_id:string;response:string;is_correct:boolean;created_at:string}

export async function listGiftResponses(giftId:string,limit=200):Promise<GiftResponseRecord[]>{
  const {data,error}=await db()
    .from('experience_responses')
    .select('*')
    .eq('experience_id',giftId)
    .order('created_at',{ascending:false})
    .limit(limit)

  if(error)throw error

  const rows=data??[]
  const visitorIds=[...new Set(rows.map((r:any)=>r.visitor_id).filter(Boolean))]
  const questionIds=[...new Set(rows.map((r:any)=>r.question_id).filter(Boolean))]

  const [visitors,questions]=await Promise.all([
    visitorIds.length
      ? db().from('experience_visitors').select('visitor_id,visitor_name').eq('experience_id',giftId).in('visitor_id',visitorIds)
      : Promise.resolve({data:[],error:null}),
    questionIds.length
      ? db().from('experience_questions').select('id,prompt').eq('experience_id',giftId).in('id',questionIds)
      : Promise.resolve({data:[],error:null})
  ])

  if(visitors.error)throw visitors.error
  if(questions.error)throw questions.error

  const visitorNames=new Map((visitors.data??[]).map((v:any)=>[v.visitor_id,v.visitor_name]))
  const prompts=new Map((questions.data??[]).map((q:any)=>[q.id,q.prompt]))

  return rows.map((r:any)=>({
    id:r.id,
    visitorId:r.visitor_id,
    visitorName:visitorNames.get(r.visitor_id)??'Guest',
    questionId:r.question_id,
    prompt:prompts.get(r.question_id)??'Removed question',
    response:r.response,
    isCorrect:bool(r.is_correct),
    createdAt:r.created_at
  }))
}

export async function listGiftWishes(giftId:string):Promise<Wish[]>{
  const {data,error}=await db().from('wishes').select('id,name,message,approved,created_at').eq('experience_id',giftId).order('approved').order('created_at',{ascending:false})
  if(error)throw error
  return (data??[]).map(r=>({id:r.id,name:r.name,message:r.message,approved:bool(r.approved),createdAt:r.created_at}))
}

export async function getGiftStats(giftId:string):Promise<GiftStats>{
  const [visitors,responses,wishes]=await Promise.all([listGiftVisitors(giftId,500),listGiftResponses(giftId,200),db().from('wishes').select('approved').eq('experience_id',giftId)])
  if(wishes.error)throw wishes.error
  const w=wishes.data??[]
  return {visits:visitors.length,opened:visitors.length,quizCompleted:visitors.filter(v=>v.quizTotal!==null&&v.quizTotal>0).length,filmWatched:visitors.filter(v=>v.progress.filmDone).length,completed:visitors.filter(v=>v.progress.completed).length,responses:responses.length,wishesPending:w.filter(x=>!bool(x.approved)).length,wishesApproved:w.filter(x=>bool(x.approved)).length,lastVisitAt:visitors.reduce<string|null>((a,v)=>!a||v.lastSeenAt>a?v.lastSeenAt:a,null),visitors,recentResponses:responses}
}

export async function getGiftDetail(giftId:string):Promise<GiftDetailRecord|null>{
  const e=await getGiftExperience(giftId)
  if(!e)return null
  const [sections,media,music,questions,wishes]=await Promise.all([listGiftSections(giftId),listGiftMedia(giftId),listGiftMusic(giftId),listGiftQuestions(giftId),listGiftWishes(giftId)])
  return {experience:e,sections,media,music,questions,approvedWishes:wishes.filter(w=>w.approved)}
}

export async function getPublicGiftDetail(experience:GiftExperienceRecord):Promise<GiftDetailRecord>{
  const [sections,media,music,questions,wishes]=await Promise.all([listGiftSections(experience.id),listGiftMedia(experience.id),listGiftMusic(experience.id),listGiftQuestions(experience.id),listGiftWishes(experience.id)])
  return {experience:{...experience,accessToken:'',recipientEmail:'',accessPinHash:null},sections,media,music,questions:questions.filter(q=>q.active),approvedWishes:wishes.filter(w=>w.approved).map(w=>({...w,approved:true}))}
}

export async function giftMediaUsage(giftId:string,url:string):Promise<string[]>{
  const [sections,music]=await Promise.all([listGiftSections(giftId),listGiftMusic(giftId)]),usage:string[]=[]
  for(const s of sections)if(JSON.stringify(s.content).includes(JSON.stringify(url))||JSON.stringify(s.config).includes(JSON.stringify(url)))usage.push(`Section: ${s.title||SECTION_DEFS[s.type].label}`)
  for(const m of music)if(m.url===url)usage.push(`Music: ${m.type}`)
  return usage
}

export async function deleteGiftExperience(giftId:string):Promise<boolean>{
  const media=await listGiftMedia(giftId)
  const client=db()
  if(media.length){
    const {error:storageError}=await client.storage.from(STORAGE_BUCKET).remove(media.map(m=>storagePath(m.filename)))
    if(storageError)throw storageError
  }
  const {data,error}=await client.from('experiences').delete().eq('id',giftId).select('id')
  if(error)throw error
  return !!data?.length
}

export async function duplicateGiftExperience(giftId:string):Promise<GiftExperienceRecord|null>{
  const source=await getGiftExperience(giftId)
  if(!source)return null
  const [media,sections,music,questions]=await Promise.all([listGiftMedia(giftId),listGiftSections(giftId),listGiftMusic(giftId),listGiftQuestions(giftId)])
  const newId=id(),stamp=now(),slug=await uniqueSlug(source.preferredName||source.recipientName)
  const client=db()
  const copied:{old:GiftMediaRecord;filename:string}[]=[]
  const uploadedPaths:string[]=[]
  try{
    for(const item of media){
      const extension=item.filename.includes('.')?`.${item.filename.split('.').pop()}`:''
      const filename=`${id()}${extension}`
      const sourcePath=storagePath(item.filename)
      const targetPath=storagePath(filename)
      const downloaded=await client.storage.from(STORAGE_BUCKET).download(sourcePath)
      if(downloaded.error)throw downloaded.error
      const uploaded=await client.storage.from(STORAGE_BUCKET).upload(targetPath,downloaded.data,{contentType:item.mime,upsert:false})
      if(uploaded.error)throw uploaded.error
      uploadedPaths.push(targetPath)
      copied.push({old:item,filename})
    }

    const created=await client.from('experiences').insert({id:newId,recipient_name:source.recipientName,preferred_name:source.preferredName,occasion:source.occasion,relationship:source.relationship,gift_title:source.giftTitle,description:source.description,recipient_email:source.recipientEmail,sender_name:source.senderName,slug,access_token:token(),access_pin_hash:null,template:source.template,status:'draft',theme:source.theme,vars:source.vars,created_at:stamp,updated_at:stamp,published_at:null})
    if(created.error)throw created.error

    if(copied.length){
      const result=await client.from('experience_media').insert(copied.map(c=>({id:id(),experience_id:newId,filename:c.filename,url:`/api/gift-media/${newId}/${c.filename}`,kind:c.old.kind,mime:c.old.mime,size:c.old.size,original_name:c.old.originalName,caption:c.old.caption,description:c.old.description,position:c.old.position,is_cover:c.old.isCover,created_at:stamp})))
      if(result.error)throw result.error
    }
    if(sections.length){
      const result=await client.from('experience_sections').insert(sections.map(s=>({id:id(),experience_id:newId,section_type:s.type,title:s.title,content:s.content,config:s.config,position:s.position,is_active:s.active,created_at:stamp,updated_at:stamp})))
      if(result.error)throw result.error
    }
    if(music.length){
      const result=await client.from('experience_music').insert(music.map(m=>({id:id(),experience_id:newId,music_type:m.type,url:m.url,title:m.title,config:{volume:m.volume,startAt:m.startAt,fadeIn:m.fadeIn,fadeOut:m.fadeOut,transition:m.transition},updated_at:stamp})))
      if(result.error)throw result.error
    }
    if(questions.length){
      const result=await client.from('experience_questions').insert(questions.map(q=>({id:id(),experience_id:newId,kind:q.kind,prompt:q.prompt,options:q.options,correct_index:q.correctIndex,correct_answer:q.correctAnswer,note:q.note,position:q.position,active:q.active,created_at:stamp,updated_at:stamp})))
      if(result.error)throw result.error
    }
    return getGiftExperience(newId)
  }catch(error){
    await client.from('experiences').delete().eq('id',newId)
    if(uploadedPaths.length){
      const cleanup=await client.storage.from(STORAGE_BUCKET).remove(uploadedPaths)
      if(cleanup.error)console.error('[Everlight] Could not clean up duplicated media:',cleanup.error)
    }
    throw error
  }
}

export function normalizeAnswer(value:string):string{return normalizeRiddleAnswer(value)}

export function checkGiftAnswer(question:GiftQuestionRecord,response:string):{correct:boolean;stored:string}{
  if(question.kind==='riddle')return {correct:riddleMatches(response,question.correctAnswer),stored:response}
  const index=question.options.findIndex(x=>x===response)
  return {correct:index>=0&&index===question.correctIndex,stored:response}
}

export type { FilmTransition }