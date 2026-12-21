"use strict";
const $ = id => document.getElementById(id);
const has = value => typeof value === "string" && value.trim().length > 0;
const node = (tag, cls, value) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (value !== undefined) el.textContent = value;
  return el;
};
function safeURL(value, kind="http") {
  if (!has(value)) return "";
  try {
    const parsed = new URL(value, document.baseURI);
    if (kind === "email") return parsed.protocol === "mailto:" ? value : "";
    if (kind === "asset") return /^(https?:|file:)$/.test(parsed.protocol) && (parsed.origin === location.origin || /^https?:/.test(parsed.protocol)) ? value : "";
    return /^https?:$/.test(parsed.protocol) ? value : "";
  } catch { return ""; }
}
function link(label, url, kind="http") {
  const href = safeURL(url, kind);
  if (!href) return null;
  const a = node("a", "", label); a.href=href;
  if (kind !== "email") { a.target="_blank"; a.rel="noopener noreferrer"; }
  return a;
}
function appendIf(container, child) { if (child) container.append(child); }
function addText(container, tag, cls, value) { if(has(value)) container.append(node(tag,cls,value)); }
function sectionVisibility(id, count) {
  $(id).hidden = !count;
  document.querySelectorAll('nav a[href="#'+id+'"]').forEach(a=>a.hidden=!count);
}
function renderProfile(p) {
  document.title = (p.name || "Academic Homepage") + " · Academic Homepage";
  $("nav-name").textContent=p.name || "";
  $("name").textContent=p.name || "";
  if(has(p.name_zh)) $("name").append(node("small","",p.name_zh));
  $("role").textContent=[p.role,p.affiliation].filter(has).join(" · ");
  $("bio").textContent=p.bio || "";
  $("initials").textContent=p.initials || "";
  $("profile-caption").textContent=p.photo_caption || "";
  if(safeURL(p.photo,"asset")){
    const im=node("img","profile-photo"); im.src=p.photo; im.alt=p.name || "Profile photo";
    const mono=$("profile-photo").querySelector(".monogram");
    im.onload=()=>{ mono.hidden=true; }; im.onerror=()=>im.remove();
    mono.before(im);
  }
  const email=has(p.email) ? "mailto:"+p.email : "";
  for(const [label,url,kind] of [["Email",email,"email"],["GitHub",p.github],["Google Scholar",p.scholar],["ORCID",p.orcid],["CV",p.cv,"asset"]]) appendIf($("profile-links"),link(label,url,kind));
  $("publication-count").textContent=Number.isInteger(p.total_publications) && p.total_publications>0 ? p.total_publications+" total publications" : "";
  $("contact-text").textContent=p.contact_text || "";
  appendIf($("contact-link"),link(p.email,email,"email"));
  $("copyright").textContent="© "+(p.copyright_year || new Date().getFullYear())+" "+(p.name || "");
  const blocks=(list,id,cls)=>{
    const valid=(list||[]).filter(x=>has(x.title));
    for(const item of valid){ const a=node("article",cls);addText(a,"h3","",item.title);addText(a,"p","",item.description);$(id+"-list").append(a); }
    sectionVisibility(id,valid.length);
  };
  blocks(p.research_interests,"research","research");blocks(p.current_research,"projects","");
  const education=(p.education||[]).filter(e=>has(e.institution));
  for(const e of education){
    const line=node("article","education-entry");const body=node("div");
    line.append(node("time","",e.period||"")); addText(body,"h3","",e.institution);addText(body,"p","",e.degree);addText(body,"p","",e.detail);line.append(body);$("education-list").append(line);
  }
  sectionVisibility("education",education.length);
  const honors=(p.honors||[]).filter(e=>has(e.title));
  honors.forEach(e=>$("honors-list").append(node("li","",[e.year,e.title].filter(has).join(" — "))));
  sectionVisibility("honors",honors.length);
  sectionVisibility("contact",has(p.contact_text)||has(p.email));
}
// Publications are grouped by category. The order here is the order on the page.
const PUBLICATION_CATEGORIES = [
  ["Multimodal Learning", [
    "multimodal learning", "多模态学习"
  ]],
  ["Multimodal Understanding", [
    "multimodal understanding", "vision-language models",
    "vision language models", "多模态理解", "视觉语言模型"
  ]],
  ["Embodied Intelligence", [
    "embodied intelligence", "embodied ai", "具身智能"
  ]],
  ["Image Processing", [
    "image processing", "computer vision",
    "图像处理", "计算机视觉"
  ]],
  ["Other", [
    "other", "others", "其他"
  ]]
];
function publicationCategory(value) {
  const normalized=String(value||"").trim().toLowerCase().replace(/\s+/g," ");
  return PUBLICATION_CATEGORIES.find(([,aliases])=>aliases.includes(normalized))?.[0] || "Other";
}
function renderPapers(papers, profile){
  const filled=papers.filter(p=>has(p.title));
  const groups=new Map(PUBLICATION_CATEGORIES.map(([name])=>[name,[]]));
  for (const paper of filled) groups.get(publicationCategory(paper.category)).push(paper);
  const newestFirst=(a,b)=>(Number(b.year)||0)-(Number(a.year)||0);
  function renderGroup(items,id,label){
    const container=$(id);
    if (items.length && label) container.append(node("h3","publication-group-label",label));
    for(const p of items){
      const imgPath=safeURL(p.image,"asset");
      const item=node("article","publication"+(p.highlight?" highlight":"")+(imgPath?"":" no-image"));
      if(imgPath){const img=node("img","paper-image");img.src=imgPath;img.alt=p.title+" — paper illustration";img.loading="lazy";img.onerror=()=>{img.remove();item.classList.add("no-image");};item.append(img);}
      const body=node("div");
      const label=[p.venue,Number.isInteger(p.year)?String(p.year):"",p.method].filter(has).join(" · ");
      addText(body,"div","venue",label);
      const heading=node("h3");const anchored=link(p.title,p.paper_url);
      if(anchored){anchored.className="title";heading.append(anchored);}else heading.append(node("span","title",p.title));
      body.append(heading);addText(body,"p","authors",p.title_zh);
      const a=(p.authors||[]).filter(has);
      if(a.length){const line=node("p","authors");a.forEach((author,index)=>{if(index)line.append(document.createTextNode(", "));const normalized=author.replace(/[*†‡]/g,"").trim().toLowerCase();if(normalized===String(profile.name||"").toLowerCase())line.append(node("strong","",author));else line.append(document.createTextNode(author));});body.append(line);}
      addText(body,"p","pub-desc",p.description);
      const links=node("div","paper-links");
      [["Paper",p.paper_url],["Code",p.code_url],["Project",p.project_url]].forEach(([l,url])=>appendIf(links,link(l,url)));
      if(links.childElementCount)body.append(links);
      item.append(body);container.append(item);
    }
  }
  for (const [name,items] of groups) {
    if(items.length) renderGroup(items.sort(newestFirst),"selected-papers",name);
  }
  sectionVisibility("publications",filled.length);
}
function renderNews(news){
  const items=news.filter(n=>has(n.text));
  for(const n of items){$("news-list").append(node("dt","",n.date||""));const dd=node("dd","");appendIf(dd,link(n.text,n.url)||node("span","",n.text));$("news-list").append(dd);}
  sectionVisibility("news",items.length);
}
async function loadData(name){
  const response=await fetch("data/"+name+".json");
  if(!response.ok)throw Error("Could not load "+name+" ("+response.status+")");
  return response.json();
}
async function main(){
  try {
    const [profile,papers,news]=await Promise.all(["profile","publications","news"].map(loadData));
    if(!profile||!Array.isArray(papers)||!Array.isArray(news))throw Error("Invalid data format.");
    renderProfile(profile);renderPapers(papers,profile);renderNews(news);
  } catch (e) {
    const error=$("load-error");
    error.textContent=location.protocol==="file:"?"This homepage loads JSON data. Open it through GitHub Pages or a local HTTP server (python -m http.server 8000).":"The homepage data could not be loaded. Please check the JSON files.";
    error.hidden=false; console.error(e);
  }
}
main();
