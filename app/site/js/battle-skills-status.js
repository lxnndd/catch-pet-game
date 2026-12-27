"use strict";
function moveChip(id, opts){
  opts = opts || {};
  var mv = MOVES[id];
  var el = document.createElement("button");
  el.className = "learn-card" + (opts.on ? " on" : "") + (opts.cur ? " cur" : "");
  if(opts.disabled) el.disabled = true;
  var top = document.createElement("div"); top.className = "lc-top";
  var tag = document.createElement("span");
  tag.className = "type-tag" + (mv.type !== "nor" ? " t-" + mv.type : "");
  tag.textContent = TYPE_NAME[mv.type] || mv.type;
  var nm = document.createElement("b"); nm.textContent = mv.name;
  top.appendChild(tag); top.appendChild(nm);
  var sub = document.createElement("small");
  sub.textContent = (mv.power ? ("威力 " + mv.power) : "变化技") + (mv.cat ? (" · " + mv.cat) : "") + " · PP " + ppMaxOf(id) + (opts.cur ? (opts.ppNow !== undefined ? (" · 剩余 " + opts.ppNow) : "") : "");
  el.appendChild(top); el.appendChild(sub);
  if(opts.cur){ var badge = document.createElement("span"); badge.className = "lc-badge"; badge.textContent = "当前"; el.appendChild(badge); }
  if(opts.locked){ var lck = document.createElement("span"); lck.className = "lc-lock"; lck.textContent = "🔒 遗传"; el.appendChild(lck); }
  if(opts.onClick) el.addEventListener("click", opts.onClick);
  bindSkillDrag(el, id, opts.side || "pool");   /* v31：每张卡都可拖 */
  bindMoveInfo(el, id);                        /* v41：长按或右键看技能介绍 */
  return el;
}
function renderLearnDialog(){
  var d = learnDlg; if(!d) return;
  var pet = d.pet, sp = byId(pet.sp);
  /* ══ v82：左池**过滤掉右边已经带着的技能** ══
     原来 d.cands 里混着已带的招，玩家把「左边那个其实已经带上的技能」往右拖，
     替换成了它自己 → 看起来就是"左边拖不到右边"（右边往左拖却有效，因为卸下是另一条分支）。
     顺手也让"左边不该出现右边已有的技能"这条规则成立。 */
  var pool = d.cands.filter(function(id){ return pet.moves.indexOf(id) < 0; });
  /* 左：候选池 */
  var left = $("learn-pool"); left.textContent = "";
  var head = document.createElement("p"); head.className = "dex-note";
  head.textContent = (d.mode === "learn")
    ? ("⬅️ 没学的（这座池子 " + pool.length + " 个）" + (pool.length ? "" : "——没有新招可换了，点「放弃」即可"))
    : "⬅️ 没学的（已解锁但没带）";
  left.appendChild(head);
  var boxes = document.createElement("div"); boxes.className = "learn-grid";
  if(!pool.length){
    var empty = document.createElement("p"); empty.className = "dex-note"; empty.textContent = "没有可学的新技能。";
    boxes.appendChild(empty);
  }
  pool.forEach(function(id){
    var owned = pet.moves.indexOf(id) >= 0;
    boxes.appendChild(moveChip(id, {
      side: "pool",
      on: d.pick === id, cur: owned, ppNow: owned ? (pet.pp[id] || 0) : undefined,
      disabled: d.mode === "learn" && owned,   /* 学习模式下已带的不能再选（避免重复） */
      onClick: function(){ d.pick = id; renderLearnDialog(); }
    }));
  });
  left.appendChild(boxes);
  /* 右：当前 4 个技能（学习模式下点一个 = 替换它） */
  var right = $("learn-cur"); right.textContent = "";
  var h2 = document.createElement("p"); h2.className = "dex-note";
  h2.textContent = "➡️ 学了的（" + pet.moves.length + " / " + SKILL_SLOTS + "）——从左边拖过来换上，拖回左边卸下";
  right.appendChild(h2);
  var cur = document.createElement("div"); cur.className = "learn-grid";
  pet.moves.forEach(function(id){
    var isLck=!!(pet.eggMove && id===pet.eggMove);
    cur.appendChild(moveChip(id, {
      side: "cur",
      cur: true, locked: isLck, ppNow: pet.pp[id] || 0,
      /* v31：不再 disabled —— 编辑模式下也能拖（这是原来「无法实现调整」的直接原因） */
      onClick: function(){
        if(d.mode !== "learn") return;
        if(isLck){ toast("🔒 遗传技能不可替换"); return; }
        if(!d.pick){ toast("把左边没学的技能拖到这里，就能换上它"); return; }
        doLearn(d.pet, d.node, d.pick, id);
      }
    }));
  });
  right.appendChild(cur);
  $("learn-confirm").textContent = (d.mode === "learn") ? "✅ 学会这个技能" : "关闭";
  $("learn-confirm").disabled = (d.mode === "learn") ? (!d.pick || pet.moves.indexOf(d.pick) >= 0) : false;
  $("learn-skip").textContent = (d.mode === "learn") ? "放弃这次机会" : "关闭";
  $("learn-skip").classList.toggle("hidden", d.mode !== "learn");
}
/* 真正学会：替换掉 oldId（技能没满时直接加上） */
function doLearn(pet, node, newId, oldId){
  if(!pet || !newId) return;
  ensureMoves(pet);
  if(oldId && pet.eggMove && oldId === pet.eggMove){ toast("🔒 遗传技能不可替换"); return; }
  var idx = pet.moves.indexOf(oldId);
  if(idx >= 0) pet.moves[idx] = newId;
  else if(pet.moves.length < SKILL_SLOTS) pet.moves.push(newId);
  else { toast("技能栏满了，先点一个旧技能换掉它"); return; }
  if(node && (pet.learned||[]).indexOf(node) < 0) pet.learned = (pet.learned||[]).concat([node]);
  syncPP(pet);
  var nm = byId(pet.sp).name;
  toast("🎓 " + nm + " 学会了「" + MOVES[newId].name + "」" + (oldId ? ("，替换了「" + MOVES[oldId].name + "」") : "") + "！");
  save();
  if(B) renderMoveRow();
  nextLearnOrClose();
}
/* 还有没处理的学习机会就继续弹，否则收摊 */
function nextLearnOrClose(){
  pendLearn = pendLearn.filter(function(x){
    return !(x.pet && (x.pet.learned||[]).indexOf(x.node) >= 0);
  });
  if(pendLearn.length){
    var nx = pendLearn[0];
    openLearnDialog(nx.pet, nx.node, "learn");
    return;
  }
  closeLearnDialog();
}
/* 放弃当前这次机会（标记为已用掉，但没学东西） */
function skipLearn(){
  var d = learnDlg;
  if(d && d.mode === "learn" && d.node){
    d.pet.learned = (d.pet.learned||[]).concat([d.node]);
    toast("这次机会先留着不用，" + byId(d.pet.sp).name + " 继续用现在的技能。");
    save();
  }
  nextLearnOrClose();
}
function closeLearnDialog(){
  var wasLearn=!!(learnDlg && learnDlg.mode==="learn");
  learnDlg = null;
  $("panel-learn").classList.add("hidden");
  if(wasLearn) pendLearn = [];
  renderSideDocks();
  updateHUD();
}
/* 队伍面板的「🔧 调整技能」 */
function openSkillEditor(pet){
  if(B){ toast("正在战斗中，先撤出再调整技能！"); return; }
  ensureMoves(pet);
  openLearnDialog(pet, null, "edit");
}
/* 按物种建满 PP（兼容：newSp 的 moves 字段；v17 起更推荐用 syncPP(pet)） */
function buildPP(sp){
  var m = {};
  var list = (sp && sp.moves) ? sp.moves : [];
  list.forEach(function(id){ if(MOVES[id]) m[id] = MOVES[id].pp; });
  /* v17：物种表主要靠 pools，moves 可能为空 → 从技能池兜底 */
  if(!Object.keys(m).length) buildSpeciesPP(sp, m);
  return m;
}
/* v17：从物种的技能池里取前 4 个可用招式建 PP（p0 优先，不足补后续池） */
function buildSpeciesPP(sp, m){
  m = m || {};
  if(!sp) return m;
  var order = ["p0","p15","p25","p35","p45","p55","p65"];
  order.forEach(function(k){
    var list = (sp.pools && sp.pools[k]) ? sp.pools[k] : [];
    for(var i=0;i<list.length && Object.keys(m).length<SKILL_SLOTS;i++){
      if(MOVES[list[i]] && !m[list[i]]) m[list[i]] = MOVES[list[i]].pp;
    }
  });
  if(!Object.keys(m).length && sp.moves) sp.moves.forEach(function(id){ if(MOVES[id]) m[id]=MOVES[id].pp; });
  return m;
}
/* 敌方招式池用尽时重建：优先用敌方 fighter 自己的技能（v17 宠物自带 4 招） */
function foePPReset(){
  var f = B && B.foe;
  var list = (f && f.moves && f.moves.length) ? f.moves : ((B && B.esp && B.esp.moves) || []);
  var m = {};
  list.forEach(function(id){ if(MOVES[id]) m[id] = MOVES[id].pp; });
  if(f) f.pp = m;
  B.ePP = m;
}

/* ══════════ v17 技能系统：4 技能槽 + 7 个学习等级点 ══════════
   规则（用户定稿）：
   · 每只宠最多 4 个技能
   · 1 级从「初始池 p0」里挑 4 个学会（不足 4 个有几学几）
   · 升到 15 / 25 / 35 / 45 / 55 / 65 / 75 级时，各自解锁对应的一座技能池，
     玩家从该池里**挑一个**替换掉现有的一个技能（也可以放弃）
   · 每座池只解锁一次（pet.learned 记录已用等级点）
   · 平时可以在队伍面板「🔧 调整技能」里用已解锁池里的任意技能自由换装 */
var SKILL_SLOTS = 4;
var LEARN_NODES = [15, 25, 35, 45, 55, 65, 75];
/* 等级点 → 物种技能池的键（p0 是初始池，对应 1 级） */
function poolKeyAt(lv){
  if(lv < 15) return "p0";
  if(lv < 25) return "p15";
  if(lv < 35) return "p25";
  if(lv < 45) return "p35";
  if(lv < 55) return "p45";
  if(lv < 65) return "p55";
  return "p65";
}
/* 该等级点对应的池键（升级弹窗用，直接按节点取；75 级节点复用 p65 终极池） */
function poolKeyOfNode(node){ return "p" + (node === 1 ? 0 : (node > 65 ? 65 : node)); }

/* 物种技能池：新数据用 sp.pools{p0,p15,...}；老数据只有 sp.moves[3] → 兼容成 p0 */
function spPools(sp){
  if(!sp) return { p0: [] };
  if(sp.pools) return sp.pools;
  return { p0: (sp.moves || []).slice() };
}
/* 宠物当前技能（4 个）：优先宠物自身，旧存档回落到物种表 */
function movesOf(pet){
  if(!pet) return [];
  if(pet.moves && pet.moves.length) return pet.moves;
  var sp = byId(pet.sp);
  return (sp && sp.moves) ? sp.moves.slice(0, SKILL_SLOTS) : [];
}
/* 初始化/修正宠物的技能与 PP（存档迁移、捕捉、初始化都走这里） */
function ensureMoves(pet){
  if(!pet) return pet;
  var sp = byId(pet.sp);
  if(!sp) return pet;
  var pools = spPools(sp);
  if(!pet.learned) pet.learned = [];
  if(!pet.moves || !pet.moves.length){
    /* 初次获得：从初始池取，不足 4 个就按 p15→p65 顺序往后借（官方很多宠低等级只有 2~3 招） */
    var order = ["p0","p15","p25","p35","p45","p55","p65"];
    var got = [];
    order.forEach(function(k){
      var list = (pools[k] || []);
      for(var i=0;i<list.length && got.length<SKILL_SLOTS;i++){ if(got.indexOf(list[i])<0) got.push(list[i]); }
    });
    pet.moves = got.slice(0, SKILL_SLOTS);
    if(!pet.moves.length && sp.moves) pet.moves = sp.moves.slice(0, SKILL_SLOTS);
  }
  /* 技能必须存在于招表里，否则剔除 */
  pet.moves = pet.moves.filter(function(id){ return !!MOVES[id]; });
  if(pet.eggMove && MOVES[pet.eggMove] && !(pet.st && pet.st.origSp) && pet.moves.indexOf(pet.eggMove)<0){
    if(pet.moves.length<SKILL_SLOTS) pet.moves.unshift(pet.eggMove);
    else{
      var repIdx=pet.moves.length-1;
      pet.moves[repIdx]=pet.eggMove;
    }
  }
  /* ══ v41 修复：不再「补满 4 个槽」，只保证至少留 1 个 ══
     原来这里只要技能不足 4 个就从池子补满，于是 v31 的「拖回左边卸下技能」永远保持不住：
     卸到 3 个 → 下次打开面板/再拖一次，ensureMoves 就把第 4 个补回来了。
     而 applySkillDrop 又在判断「只剩 1 个不许再卸」之前先调了 ensureMoves，
     导致那条保护也失效（削到 1 个还会被补成 4 个再卸掉 1 个 → 变成 3 个）。
     现在：只有当技能栏空了（或全是坏 id）才补 1 个，避免战斗时无招可用；
     玩家主动卸到 1~3 个是合法状态，予以保留（旧存档只有 3 个技能也照此保留）。 */
  if(!pet.moves.length){
    var order2 = ["p0","p15","p25","p35","p45","p55","p65"];
    for(var oi=0; oi<order2.length && !pet.moves.length; oi++){
      var list2 = (pools[order2[oi]] || []);
      for(var li=0; li<list2.length; li++){
        if(MOVES[list2[li]]){ pet.moves = [list2[li]]; break; }
      }
    }
  }
  syncPP(pet);
  return pet;
}
/* v29：招式 PP 上限的统一读取口（招表里 pp 缺失/非法时兜底 10，避免界面出现 undefined） */
function ppMaxOf(id){
  var m=MOVES[id];
  return (m && typeof m.pp==="number" && m.pp>0) ? m.pp : 10;
}
/* PP 与技能对齐：保留已有消耗，新技能补满 */
function syncPP(pet){
  if(!pet) return;
  if(!pet.pp || pet.ppSp !== pet.sp) pet.pp = {};
  var m = {};
  pet.moves = pet.moves.filter(function(id){ return !!MOVES[id]; });   /* v29：剔除坏 id，防 undefined */
  pet.moves.forEach(function(id){
    var cur = pet.pp[id];
    m[id] = (cur === undefined || cur === null) ? ppMaxOf(id) : Math.min(cur, ppMaxOf(id));
  });
  pet.pp = m;
  pet.ppSp = pet.sp;
}
/* 已解锁的技能池键（按当前等级） */
function unlockedPoolKeys(pet){
  var keys = ["p0"];
  var lv = pet.lv || 1;
  LEARN_NODES.forEach(function(node){ if(lv >= node) keys.push(poolKeyOfNode(node)); });
  return keys;
}
/* 待学习的机会：返回还没用掉的、等级已到的技能池（按等级从小到大） */
function pendingLearnNodes(pet){
  if(!pet) return [];
  var learned = pet.learned || [];
  return LEARN_NODES.filter(function(node){ return (pet.lv || 1) >= node && learned.indexOf(node) < 0; });
}
/* 某个池里、还没在这只宠身上的候选技能 */
function poolCandidates(pet, poolKey){
  var sp = byId(pet.sp);
  var pools = spPools(sp);
  var list = (pools[poolKey] || []).filter(function(id){ return MOVES[id] && pet.moves.indexOf(id) < 0; });
  /* 若这个池空（官方没给这段等级的技能），仅退化到「已解锁池里还没学的」，严禁跨级泄漏高等级大招 */
  if(!list.length){
    var all = [];
    unlockedPoolKeys(pet).forEach(function(k){ (pools[k] || []).forEach(function(id){ if(MOVES[id]) all.push(id); }); });
    list = all.filter(function(id, i){ return all.indexOf(id) === i && pet.moves.indexOf(id) < 0; });
  }
  return list;
}
var SKY_RATE={plain:0.12,forest:0.2,water:0.18,flower:0.26,ocean:0.24,volcano:0.1,mine:0,snow:0.14,desert:0.16};

/* ══════════ v17 宠物头像（大头照）══════════
   规则（用户定稿）：**每只宠都必须有头像，拿不到图的宠物不收录**。
   头像以 128×128 WebP 内联在此（base64，键 = 物种 id，平均 4KB/张）。
   注入脚本 tools/inject-v17-avatars.mjs 会整段替换 AVATARS 的内容。 */
var AVATARS = {"kz-001":1,"kz-002":1,"kz-003":1,"kz-004":1,"kz-005":1,"kz-006":1,"kz-007":1,"kz-008":1,"kz-009":1,"kz-010":1,"kz-011":1,"kz-012":1,"kz-013":1,"kz-014":1,"kz-015":1,"kz-016":1,"kz-017":1,"kz-018":1,"kz-019":1,"kz-020":1,"kz-021":1,"kz-022":1,"kz-023":1,"kz-024":1,"kz-025":1,"kz-026":1,"kz-027":1,"kz-028":1,"kz-029":1,"kz-030":1,"kz-031":1,"kz-032":1,"kz-033":1,"kz-034":1,"kz-035":1,"kz-036":1,"kz-037":1,"kz-040":1,"kz-041":1,"kz-047":1,"kz-048":1,"kz-049":1,"kz-050":1,"kz-051":1,"kz-053":1,"kz-054":1,"kz-055":1,"kz-063":1,"kz-064":1,"kz-065":1,"kz-070":1,"kz-071":1,"kz-072":1,"kz-073":1,"kz-074":1,"kz-075":1,"kz-076":1,"kz-077":1,"kz-078":1,"kz-089":1,"kz-090":1,"kz-091":1,"kz-099":1,"kz-100":1,"kz-101":1,"kz-105":1,"kz-106":1,"kz-107":1,"kz-111":1,"kz-112":1,"kz-113":1,"kz-115":1,"kz-116":1,"kz-117":1,"kz-130":1,"kz-131":1,"kz-132":1,"kz-137":1,"kz-143":1,"kz-144":1,"kz-145":1,"kz-146":1,"kz-149":1,"kz-150":1,"kz-151":1,"kz-152":1,"kz-153":1,"kz-157":1,"kz-158":1,"kz-159":1,"kz-163":1,"kz-164":1,"kz-165":1,"kz-172":1,"kz-173":1,"kz-174":1,"kz-175":1,"kz-176":1,"kz-177":1,"kz-178":1,"kz-179":1,"kz-180":1,"kz-188":1,"kz-189":1,"kz-190":1,"kz-192":1,"kz-193":1,"kz-194":1,"kz-195":1,"kz-211":1,"kz-212":1,"kz-213":1,"kz-216":1,"kz-217":1,"kz-218":1,"kz-230":1,"kz-231":1,"kz-234":1,"kz-235":1,"kz-236":1,"kz-240":1,"kz-241":1,"kz-242":1,"kz-243":1,"kz-244":1,"kz-245":1,"kz-246":1,"kz-247":1,"kz-248":1,"kz-249":1,"kz-250":1,"kz-251":1,"kz-252":1,"kz-253":1,"kz-254":1,"kz-264":1,"kz-265":1,"kz-266":1,"kz-267":1,"kz-268":1,"kz-269":1,"kz-273":1,"kz-274":1,"kz-275":1,"kz-282":1,"kz-283":1,"kz-284":1,"kz-291":1,"kz-292":1,"kz-293":1,"kz-294":1,"kz-295":1,"kz-296":1,"kz-306":1,"kz-307":1,"kz-308":1,"kz-335":1,"kz-336":1,"kz-337":1,"kz-347":1,"kz-348":1,"kz-349":1,"kz-392":1,"kz-393":1,"kz-394":1,"kz-410":1,"kz-411":1,"kz-412":1,"kz-422":1,"kz-423":1,"kz-424":1,"kz-458":1,"kz-459":1,"kz-460":1,"kz-489":1,"kz-490":1,"kz-491":1,"kz-505":1,"kz-509":1,"kz-510":1,"pk-001":1,"pk-002":1,"pk-003":1,"pk-004":1,"pk-005":1,"pk-006":1,"pk-007":1,"pk-008":1,"pk-009":1,"pk-010":1,"pk-011":1,"pk-012":1,"pk-013":1,"pk-014":1,"pk-015":1,"pk-016":1,"pk-017":1,"pk-018":1,"pk-019":1,"pk-020":1,"pk-021":1,"pk-022":1,"pk-023":1,"pk-024":1,"pk-025":1,"pk-026":1,"pk-027":1,"pk-028":1,"pk-029":1,"pk-030":1,"pk-031":1,"pk-032":1,"pk-033":1,"pk-034":1,"pk-035":1,"pk-036":1,"pk-037":1,"pk-038":1,"pk-039":1,"pk-040":1,"pk-041":1,"pk-042":1,"pk-043":1,"pk-044":1,"pk-045":1,"pk-046":1,"pk-047":1,"pk-048":1,"pk-049":1,"pk-050":1,"pk-051":1,"pk-052":1,"pk-053":1,"pk-054":1,"pk-055":1,"pk-056":1,"pk-057":1,"pk-058":1,"pk-059":1,"pk-060":1,"pk-061":1,"pk-062":1,"pk-063":1,"pk-064":1,"pk-065":1,"pk-066":1,"pk-067":1,"pk-068":1,"pk-069":1,"pk-070":1,"pk-071":1,"pk-072":1,"pk-073":1,"pk-074":1,"pk-075":1,"pk-076":1,"pk-077":1,"pk-078":1,"pk-079":1,"pk-080":1,"pk-081":1,"pk-082":1,"pk-083":1,"pk-084":1,"pk-085":1,"pk-086":1,"pk-087":1,"pk-088":1,"pk-089":1,"pk-090":1,"pk-091":1,"pk-092":1,"pk-093":1,"pk-094":1,"pk-095":1,"pk-096":1,"pk-097":1,"pk-098":1,"pk-099":1,"pk-100":1,"pk-1000":1,"pk-1001":1,"pk-1002":1,"pk-1003":1,"pk-1004":1,"pk-1005":1,"pk-1006":1,"pk-1007":1,"pk-1008":1,"pk-1009":1,"pk-101":1,"pk-1010":1,"pk-1011":1,"pk-1012":1,"pk-1013":1,"pk-1014":1,"pk-1015":1,"pk-1016":1,"pk-1017":1,"pk-1018":1,"pk-1019":1,"pk-102":1,"pk-1020":1,"pk-1021":1,"pk-1022":1,"pk-1023":1,"pk-1024":1,"pk-1025":1,"pk-103":1,"pk-104":1,"pk-105":1,"pk-106":1,"pk-107":1,"pk-108":1,"pk-109":1,"pk-110":1,"pk-111":1,"pk-112":1,"pk-113":1,"pk-114":1,"pk-115":1,"pk-116":1,"pk-117":1,"pk-118":1,"pk-119":1,"pk-120":1,"pk-121":1,"pk-122":1,"pk-123":1,"pk-124":1,"pk-125":1,"pk-126":1,"pk-127":1,"pk-128":1,"pk-129":1,"pk-130":1,"pk-131":1,"pk-132":1,"pk-133":1,"pk-134":1,"pk-135":1,"pk-136":1,"pk-137":1,"pk-138":1,"pk-139":1,"pk-140":1,"pk-141":1,"pk-142":1,"pk-143":1,"pk-144":1,"pk-145":1,"pk-146":1,"pk-147":1,"pk-148":1,"pk-149":1,"pk-150":1,"pk-151":1,"pk-152":1,"pk-153":1,"pk-154":1,"pk-155":1,"pk-156":1,"pk-157":1,"pk-158":1,"pk-159":1,"pk-160":1,"pk-161":1,"pk-162":1,"pk-163":1,"pk-164":1,"pk-165":1,"pk-166":1,"pk-167":1,"pk-168":1,"pk-169":1,"pk-170":1,"pk-171":1,"pk-172":1,"pk-173":1,"pk-174":1,"pk-175":1,"pk-176":1,"pk-177":1,"pk-178":1,"pk-179":1,"pk-180":1,"pk-181":1,"pk-182":1,"pk-183":1,"pk-184":1,"pk-185":1,"pk-186":1,"pk-187":1,"pk-188":1,"pk-189":1,"pk-190":1,"pk-191":1,"pk-192":1,"pk-193":1,"pk-194":1,"pk-195":1,"pk-196":1,"pk-197":1,"pk-198":1,"pk-199":1,"pk-200":1,"pk-201":1,"pk-202":1,"pk-203":1,"pk-204":1,"pk-205":1,"pk-206":1,"pk-207":1,"pk-208":1,"pk-209":1,"pk-210":1,"pk-211":1,"pk-212":1,"pk-213":1,"pk-214":1,"pk-215":1,"pk-216":1,"pk-217":1,"pk-218":1,"pk-219":1,"pk-220":1,"pk-221":1,"pk-222":1,"pk-223":1,"pk-224":1,"pk-225":1,"pk-226":1,"pk-227":1,"pk-228":1,"pk-229":1,"pk-230":1,"pk-231":1,"pk-232":1,"pk-233":1,"pk-234":1,"pk-235":1,"pk-236":1,"pk-237":1,"pk-238":1,"pk-239":1,"pk-240":1,"pk-241":1,"pk-242":1,"pk-243":1,"pk-244":1,"pk-245":1,"pk-246":1,"pk-247":1,"pk-248":1,"pk-249":1,"pk-250":1,"pk-251":1,"pk-252":1,"pk-253":1,"pk-254":1,"pk-255":1,"pk-256":1,"pk-257":1,"pk-258":1,"pk-259":1,"pk-260":1,"pk-261":1,"pk-262":1,"pk-263":1,"pk-264":1,"pk-265":1,"pk-266":1,"pk-267":1,"pk-268":1,"pk-269":1,"pk-270":1,"pk-271":1,"pk-272":1,"pk-273":1,"pk-274":1,"pk-275":1,"pk-276":1,"pk-277":1,"pk-278":1,"pk-279":1,"pk-280":1,"pk-281":1,"pk-282":1,"pk-283":1,"pk-284":1,"pk-285":1,"pk-286":1,"pk-287":1,"pk-288":1,"pk-289":1,"pk-290":1,"pk-291":1,"pk-292":1,"pk-293":1,"pk-294":1,"pk-295":1,"pk-296":1,"pk-297":1,"pk-298":1,"pk-299":1,"pk-300":1,"pk-301":1,"pk-302":1,"pk-303":1,"pk-304":1,"pk-305":1,"pk-306":1,"pk-307":1,"pk-308":1,"pk-309":1,"pk-310":1,"pk-311":1,"pk-312":1,"pk-313":1,"pk-314":1,"pk-315":1,"pk-316":1,"pk-317":1,"pk-318":1,"pk-319":1,"pk-320":1,"pk-321":1,"pk-322":1,"pk-323":1,"pk-324":1,"pk-325":1,"pk-326":1,"pk-327":1,"pk-328":1,"pk-329":1,"pk-330":1,"pk-331":1,"pk-332":1,"pk-333":1,"pk-334":1,"pk-335":1,"pk-336":1,"pk-337":1,"pk-338":1,"pk-339":1,"pk-340":1,"pk-341":1,"pk-342":1,"pk-343":1,"pk-344":1,"pk-345":1,"pk-346":1,"pk-347":1,"pk-348":1,"pk-349":1,"pk-350":1,"pk-351":1,"pk-352":1,"pk-353":1,"pk-354":1,"pk-355":1,"pk-356":1,"pk-357":1,"pk-358":1,"pk-359":1,"pk-360":1,"pk-361":1,"pk-362":1,"pk-363":1,"pk-364":1,"pk-365":1,"pk-366":1,"pk-367":1,"pk-368":1,"pk-369":1,"pk-370":1,"pk-371":1,"pk-372":1,"pk-373":1,"pk-374":1,"pk-375":1,"pk-376":1,"pk-377":1,"pk-378":1,"pk-379":1,"pk-380":1,"pk-381":1,"pk-382":1,"pk-383":1,"pk-384":1,"pk-385":1,"pk-386":1,"pk-387":1,"pk-388":1,"pk-389":1,"pk-390":1,"pk-391":1,"pk-392":1,"pk-393":1,"pk-394":1,"pk-395":1,"pk-396":1,"pk-397":1,"pk-398":1,"pk-399":1,"pk-400":1,"pk-401":1,"pk-402":1,"pk-403":1,"pk-404":1,"pk-405":1,"pk-406":1,"pk-407":1,"pk-408":1,"pk-409":1,"pk-410":1,"pk-411":1,"pk-412":1,"pk-413":1,"pk-414":1,"pk-415":1,"pk-416":1,"pk-417":1,"pk-418":1,"pk-419":1,"pk-420":1,"pk-421":1,"pk-422":1,"pk-423":1,"pk-424":1,"pk-425":1,"pk-426":1,"pk-427":1,"pk-428":1,"pk-429":1,"pk-430":1,"pk-431":1,"pk-432":1,"pk-433":1,"pk-434":1,"pk-435":1,"pk-436":1,"pk-437":1,"pk-438":1,"pk-439":1,"pk-440":1,"pk-441":1,"pk-442":1,"pk-443":1,"pk-444":1,"pk-445":1,"pk-446":1,"pk-447":1,"pk-448":1,"pk-449":1,"pk-450":1,"pk-451":1,"pk-452":1,"pk-453":1,"pk-454":1,"pk-455":1,"pk-456":1,"pk-457":1,"pk-458":1,"pk-459":1,"pk-460":1,"pk-461":1,"pk-462":1,"pk-463":1,"pk-464":1,"pk-465":1,"pk-466":1,"pk-467":1,"pk-468":1,"pk-469":1,"pk-470":1,"pk-471":1,"pk-472":1,"pk-473":1,"pk-474":1,"pk-475":1,"pk-476":1,"pk-477":1,"pk-478":1,"pk-479":1,"pk-480":1,"pk-481":1,"pk-482":1,"pk-483":1,"pk-484":1,"pk-485":1,"pk-486":1,"pk-487":1,"pk-488":1,"pk-489":1,"pk-490":1,"pk-491":1,"pk-492":1,"pk-493":1,"pk-494":1,"pk-495":1,"pk-496":1,"pk-497":1,"pk-498":1,"pk-499":1,"pk-500":1,"pk-501":1,"pk-502":1,"pk-503":1,"pk-504":1,"pk-505":1,"pk-506":1,"pk-507":1,"pk-508":1,"pk-509":1,"pk-510":1,"pk-511":1,"pk-512":1,"pk-513":1,"pk-514":1,"pk-515":1,"pk-516":1,"pk-517":1,"pk-518":1,"pk-519":1,"pk-520":1,"pk-521":1,"pk-522":1,"pk-523":1,"pk-524":1,"pk-525":1,"pk-526":1,"pk-527":1,"pk-528":1,"pk-529":1,"pk-530":1,"pk-531":1,"pk-532":1,"pk-533":1,"pk-534":1,"pk-535":1,"pk-536":1,"pk-537":1,"pk-538":1,"pk-539":1,"pk-540":1,"pk-541":1,"pk-542":1,"pk-543":1,"pk-544":1,"pk-545":1,"pk-546":1,"pk-547":1,"pk-548":1,"pk-549":1,"pk-550":1,"pk-551":1,"pk-552":1,"pk-553":1,"pk-554":1,"pk-555":1,"pk-556":1,"pk-557":1,"pk-558":1,"pk-559":1,"pk-560":1,"pk-561":1,"pk-562":1,"pk-563":1,"pk-564":1,"pk-565":1,"pk-566":1,"pk-567":1,"pk-568":1,"pk-569":1,"pk-570":1,"pk-571":1,"pk-572":1,"pk-573":1,"pk-574":1,"pk-575":1,"pk-576":1,"pk-577":1,"pk-578":1,"pk-579":1,"pk-580":1,"pk-581":1,"pk-582":1,"pk-583":1,"pk-584":1,"pk-585":1,"pk-586":1,"pk-587":1,"pk-588":1,"pk-589":1,"pk-590":1,"pk-591":1,"pk-592":1,"pk-593":1,"pk-594":1,"pk-595":1,"pk-596":1,"pk-597":1,"pk-598":1,"pk-599":1,"pk-600":1,"pk-601":1,"pk-602":1,"pk-603":1,"pk-604":1,"pk-605":1,"pk-606":1,"pk-607":1,"pk-608":1,"pk-609":1,"pk-610":1,"pk-611":1,"pk-612":1,"pk-613":1,"pk-614":1,"pk-615":1,"pk-616":1,"pk-617":1,"pk-618":1,"pk-619":1,"pk-620":1,"pk-621":1,"pk-622":1,"pk-623":1,"pk-624":1,"pk-625":1,"pk-626":1,"pk-627":1,"pk-628":1,"pk-629":1,"pk-630":1,"pk-631":1,"pk-632":1,"pk-633":1,"pk-634":1,"pk-635":1,"pk-636":1,"pk-637":1,"pk-638":1,"pk-639":1,"pk-640":1,"pk-641":1,"pk-642":1,"pk-643":1,"pk-644":1,"pk-645":1,"pk-646":1,"pk-647":1,"pk-648":1,"pk-649":1,"pk-650":1,"pk-651":1,"pk-652":1,"pk-653":1,"pk-654":1,"pk-655":1,"pk-656":1,"pk-657":1,"pk-658":1,"pk-659":1,"pk-660":1,"pk-661":1,"pk-662":1,"pk-663":1,"pk-664":1,"pk-665":1,"pk-666":1,"pk-667":1,"pk-668":1,"pk-669":1,"pk-670":1,"pk-671":1,"pk-672":1,"pk-673":1,"pk-674":1,"pk-675":1,"pk-676":1,"pk-677":1,"pk-678":1,"pk-679":1,"pk-680":1,"pk-681":1,"pk-682":1,"pk-683":1,"pk-684":1,"pk-685":1,"pk-686":1,"pk-687":1,"pk-688":1,"pk-689":1,"pk-690":1,"pk-691":1,"pk-692":1,"pk-693":1,"pk-694":1,"pk-695":1,"pk-696":1,"pk-697":1,"pk-698":1,"pk-699":1,"pk-700":1,"pk-701":1,"pk-702":1,"pk-703":1,"pk-704":1,"pk-705":1,"pk-706":1,"pk-707":1,"pk-708":1,"pk-709":1,"pk-710":1,"pk-711":1,"pk-712":1,"pk-713":1,"pk-714":1,"pk-715":1,"pk-716":1,"pk-717":1,"pk-718":1,"pk-719":1,"pk-720":1,"pk-721":1,"pk-722":1,"pk-723":1,"pk-724":1,"pk-725":1,"pk-726":1,"pk-727":1,"pk-728":1,"pk-729":1,"pk-730":1,"pk-731":1,"pk-732":1,"pk-733":1,"pk-734":1,"pk-735":1,"pk-736":1,"pk-737":1,"pk-738":1,"pk-739":1,"pk-740":1,"pk-741":1,"pk-742":1,"pk-743":1,"pk-744":1,"pk-745":1,"pk-746":1,"pk-747":1,"pk-748":1,"pk-749":1,"pk-750":1,"pk-751":1,"pk-752":1,"pk-753":1,"pk-754":1,"pk-755":1,"pk-756":1,"pk-757":1,"pk-758":1,"pk-759":1,"pk-760":1,"pk-761":1,"pk-762":1,"pk-763":1,"pk-764":1,"pk-765":1,"pk-766":1,"pk-767":1,"pk-768":1,"pk-769":1,"pk-770":1,"pk-771":1,"pk-772":1,"pk-773":1,"pk-774":1,"pk-775":1,"pk-776":1,"pk-777":1,"pk-778":1,"pk-779":1,"pk-780":1,"pk-781":1,"pk-782":1,"pk-783":1,"pk-784":1,"pk-785":1,"pk-786":1,"pk-787":1,"pk-788":1,"pk-789":1,"pk-790":1,"pk-791":1,"pk-792":1,"pk-793":1,"pk-794":1,"pk-795":1,"pk-796":1,"pk-797":1,"pk-798":1,"pk-799":1,"pk-800":1,"pk-801":1,"pk-802":1,"pk-803":1,"pk-804":1,"pk-805":1,"pk-806":1,"pk-807":1,"pk-808":1,"pk-809":1,"pk-810":1,"pk-811":1,"pk-812":1,"pk-813":1,"pk-814":1,"pk-815":1,"pk-816":1,"pk-817":1,"pk-818":1,"pk-819":1,"pk-820":1,"pk-821":1,"pk-822":1,"pk-823":1,"pk-824":1,"pk-825":1,"pk-826":1,"pk-827":1,"pk-828":1,"pk-829":1,"pk-830":1,"pk-831":1,"pk-832":1,"pk-833":1,"pk-834":1,"pk-835":1,"pk-836":1,"pk-837":1,"pk-838":1,"pk-839":1,"pk-840":1,"pk-841":1,"pk-842":1,"pk-843":1,"pk-844":1,"pk-845":1,"pk-846":1,"pk-847":1,"pk-848":1,"pk-849":1,"pk-850":1,"pk-851":1,"pk-852":1,"pk-853":1,"pk-854":1,"pk-855":1,"pk-856":1,"pk-857":1,"pk-858":1,"pk-859":1,"pk-860":1,"pk-861":1,"pk-862":1,"pk-863":1,"pk-864":1,"pk-865":1,"pk-866":1,"pk-867":1,"pk-868":1,"pk-869":1,"pk-870":1,"pk-871":1,"pk-872":1,"pk-873":1,"pk-874":1,"pk-875":1,"pk-876":1,"pk-877":1,"pk-878":1,"pk-879":1,"pk-880":1,"pk-881":1,"pk-882":1,"pk-883":1,"pk-884":1,"pk-885":1,"pk-886":1,"pk-887":1,"pk-888":1,"pk-889":1,"pk-890":1,"pk-891":1,"pk-892":1,"pk-893":1,"pk-894":1,"pk-895":1,"pk-896":1,"pk-897":1,"pk-898":1,"pk-899":1,"pk-900":1,"pk-901":1,"pk-902":1,"pk-903":1,"pk-904":1,"pk-905":1,"pk-906":1,"pk-907":1,"pk-908":1,"pk-909":1,"pk-910":1,"pk-911":1,"pk-912":1,"pk-913":1,"pk-914":1,"pk-915":1,"pk-916":1,"pk-917":1,"pk-918":1,"pk-919":1,"pk-920":1,"pk-921":1,"pk-922":1,"pk-923":1,"pk-924":1,"pk-925":1,"pk-926":1,"pk-927":1,"pk-928":1,"pk-929":1,"pk-930":1,"pk-931":1,"pk-932":1,"pk-933":1,"pk-934":1,"pk-935":1,"pk-936":1,"pk-937":1,"pk-938":1,"pk-939":1,"pk-940":1,"pk-941":1,"pk-942":1,"pk-943":1,"pk-944":1,"pk-945":1,"pk-946":1,"pk-947":1,"pk-948":1,"pk-949":1,"pk-950":1,"pk-951":1,"pk-952":1,"pk-953":1,"pk-954":1,"pk-955":1,"pk-956":1,"pk-957":1,"pk-958":1,"pk-959":1,"pk-960":1,"pk-961":1,"pk-962":1,"pk-963":1,"pk-964":1,"pk-965":1,"pk-966":1,"pk-967":1,"pk-968":1,"pk-969":1,"pk-970":1,"pk-971":1,"pk-972":1,"pk-973":1,"pk-974":1,"pk-975":1,"pk-976":1,"pk-977":1,"pk-978":1,"pk-979":1,"pk-980":1,"pk-981":1,"pk-982":1,"pk-983":1,"pk-984":1,"pk-985":1,"pk-986":1,"pk-987":1,"pk-988":1,"pk-989":1,"pk-990":1,"pk-991":1,"pk-992":1,"pk-993":1,"pk-994":1,"pk-995":1,"pk-996":1,"pk-997":1,"pk-998":1,"pk-999":1,"kz-038":1,"kz-039":1,"kz-045":1,"kz-046":1,"kz-052":1,"kz-056":1,"kz-057":1,"kz-058":1,"kz-059":1,"kz-060":1,"kz-061":1,"kz-066":1,"kz-067":1,"kz-068":1,"kz-069":1,"kz-079":1,"kz-080":1,"kz-081":1,"kz-082":1,"kz-083":1,"kz-084":1,"kz-085":1,"kz-087":1,"kz-088":1,"kz-092":1,"kz-093":1,"kz-094":1,"kz-095":1,"kz-096":1,"kz-097":1,"kz-098":1,"kz-102":1,"kz-103":1,"kz-104":1,"kz-108":1,"kz-109":1,"kz-110":1,"kz-114":1,"kz-118":1,"kz-119":1,"kz-120":1,"kz-121":1,"kz-122":1,"kz-123":1,"kz-124":1,"kz-125":1,"kz-126":1,"kz-129":1,"kz-133":1,"kz-134":1,"kz-135":1,"kz-136":1,"kz-138":1,"kz-139":1,"kz-140":1,"kz-141":1,"kz-142":1,"kz-148":1,"kz-154":1,"kz-155":1,"kz-156":1,"kz-160":1,"kz-161":1,"kz-162":1,"kz-166":1,"kz-167":1,"kz-168":1,"kz-169":1,"kz-170":1,"kz-171":1,"kz-181":1,"kz-182":1,"kz-183":1,"kz-184":1,"kz-185":1,"kz-186":1,"kz-187":1,"kz-191":1,"kz-196":1,"kz-198":1,"kz-199":1,"kz-200":1,"kz-203":1,"kz-204":1,"kz-205":1,"kz-206":1,"kz-207":1,"kz-208":1,"kz-209":1,"kz-210":1,"kz-219":1,"kz-220":1,"kz-221":1,"kz-222":1,"kz-223":1,"kz-224":1,"kz-225":1,"kz-226":1,"kz-228":1,"kz-229":1,"kz-232":1,"kz-233":1,"kz-258":1,"kz-259":1,"kz-260":1,"kz-261":1,"kz-262":1,"kz-263":1,"kz-270":1,"kz-271":1,"kz-272":1,"kz-276":1,"kz-277":1,"kz-278":1,"kz-279":1,"kz-280":1,"kz-281":1,"kz-285":1,"kz-286":1,"kz-287":1,"kz-288":1,"kz-289":1,"kz-290":1,"kz-300":1,"kz-301":1,"kz-302":1,"kz-303":1,"kz-304":1,"kz-305":1,"kz-309":1,"kz-310":1,"kz-311":1,"kz-312":1,"kz-313":1,"kz-314":1,"kz-315":1,"kz-316":1,"kz-320":1,"kz-322":1,"kz-323":1,"kz-324":1,"kz-326":1,"kz-327":1,"kz-328":1,"kz-329":1,"kz-330":1,"kz-331":1,"kz-332":1,"kz-333":1,"kz-338":1,"kz-341":1,"kz-343":1,"kz-344":1,"kz-346":1,"kz-350":1,"kz-351":1,"kz-352":1,"kz-353":1,"kz-354":1,"kz-355":1,"kz-362":1,"kz-363":1,"kz-364":1,"kz-365":1,"kz-366":1,"kz-367":1,"kz-368":1,"kz-369":1,"kz-370":1,"kz-373":1,"kz-374":1,"kz-375":1,"kz-376":1,"kz-377":1,"kz-379":1,"kz-380":1,"kz-381":1,"kz-383":1,"kz-386":1,"kz-387":1,"kz-388":1,"kz-389":1,"kz-390":1,"kz-391":1,"kz-434":1,"kz-485":1,"kz-486":1,"kz-504":1,"kz-620":1,"kz-630":1,"kz-646":1,"kz-682":1,"kz-683":1,"kz-684":1,"kz-685":1,"kz-686":1,"kz-687":1,"kz-799":1,"kz-800":1,"kz-801":1,"kz-802":1,"kz-999":1,"kz-1030":1,"kz-1031":1,"kz-1032":1,"kz-1153":1,"kz-1154":1,"kz-1155":1,"kz-1187":1,"kz-1188":1,"kz-1189":1,"kz-1217":1,"kz-1218":1,"kz-1219":1,"kz-1220":1,"kz-1345":1,"kz-1346":1,"kz-1347":1,"kz-1348":1,"kz-1584":1,"kz-1657":1,"kz-1658":1,"kz-1722":1,"kz-1729":1,"kz-1872":1,"kz-1875":1,"kz-1954":1,"kz-1999":1,"kz-2080":1,"kz-2102":1,"kz-2128":1,"kz-2144":1,"kz-2369":1,"kz-2370":1,"kz-2383":1,"kz-2408":1,"kz-2435":1,"kz-2484":1,"kz-2552":1,"kz-2574":1,"kz-2580":1,"kz-2581":1,"kz-2584":1,"kz-2609":1,"kz-2725":1,"kz-2729":1,"kz-2731":1,"kz-2734":1,"kz-2744":1,"kz-2776":1,"kz-2789":1,"kz-2826":1,"kz-2835":1,"kz-2993":1,"kz-3011":1,"kz-3021":1,"kz-3030":1,"kz-3031":1,"kz-3043":1,"kz-3048":1,"kz-3064":1,"kz-3086":1,"kz-3140":1,"kz-3171":1,"kz-3173":1,"kz-3269":1};
var KZ_STARTERS={ grass:["喵喵"], fire:["火花"], water:["水蓝蓝"] };


var _avatarCache = {};
var _petImgCache = {};
/* 内联 base64 → data URL（带缓存，别每次都拼字符串） */
function avatarURL(sp){
  /* v22：头像改为外置文件按需加载（原来把 1205 张 base64 内联进 HTML，整页 7.3MB，手机上解析极慢） */
  if(!sp) return "";
  if(!AVATARS || !AVATARS[sp.id]) return "";
  return "avatars/"+sp.id+".webp";
}
function petSpriteImg(sp){
  if(!sp) return null;
  var url = avatarURL(sp);
  if(!url) return null;
  var im = _petImgCache[sp.id];
  if(!im){
    im = new Image(); im._ok = false;
    im.onload = function(){ im._ok = true; };
    im.onerror = function(){ im._ok = false; };
    im.src = url;
    _petImgCache[sp.id] = im;
  }
  return im;
}
function avatarHTML(sp, cls){
  if(!sp) return "";
  var url = avatarURL(sp);
  if(!url) return "";
  return "<img class=\"pet-avatar" + (cls ? (" " + cls) : "") + "\" src=\"" + url + "\" alt=\"" + sp.name + "\">";
}
/* 把容器填成头像；没图就回退 emoji；isShiny 加异色滤镜 */
function setAvatar(el, sp, cls, isShiny){
  if(!el) return;
  var url = avatarURL(sp);
  if(sp && url){
    var img = document.createElement("img");
    img.className = "pet-avatar" + (cls ? (" " + cls) : "") + (isShiny ? " shiny-art" : "");
    if(isShiny) img.style.setProperty("--sh-hue", shinyHueOf(sp.id)+"deg");
    img.alt = sp.name;
    img.addEventListener("error", function(){ if(img.parentNode===el) el.textContent = sp.emoji; });
    img.addEventListener("load", function(){
      if(el.firstChild && el.firstChild.nodeType===3 && img.parentNode===el) el.removeChild(el.firstChild);
    });
    el.textContent = sp.emoji;
    el.appendChild(img);
    img.src = url;
    if(img.complete && img.naturalWidth>0 && el.firstChild && el.firstChild.nodeType===3) el.removeChild(el.firstChild);
  } else if(sp){
    el.textContent = sp.emoji;
  }
}

/* ── 状态异常与能力变化（参考宝可梦）── */
/* v41：能力等级扩成**官方六项** —— 攻 / 防 / 特攻 / 特防 / 速度 / 暴击。
   原来只有 攻/防/速度/暴击 四项，于是官方的「特攻 +2」「特防 −2」无处安放：
   伤害公式对物理招与特殊招都只读「攻击档 / 防御档」，导致诡计、金属音、溶解液这类招式
   「歪打正着但作用面比官方宽」（物理与特殊两侧一起受影响，界面也显示成「攻击 +2」）。
   现在：物理招读 攻/防 档，特殊招读 特攻/特防 档，与官方一致。 */
var STAGE_KEYS=["atk","def","spa","spDef","spd","crit","hit","eva"];
var STAGE_ZERO={atk:0,def:0,spa:0,spDef:0,spd:0,crit:0,hit:0,eva:0};
/* 空档位对象（含异常状态槽）。v42：把初始化收敛到这里，日后加档位不会再漏改几处字面量 */
function stZero(){ var o={status:null}; Object.keys(STAGE_ZERO).forEach(function(k){ o[k]=0; }); return o; }
function stageMul(n){ n=clamp(n||0,-6,6); return n>=0?1+0.30*n:1/(1-0.28*n); }
function stageMult(p,k){ return stageMul(p.st&&p.st[k]); }
/* 缺键补 0：旧存档的 p.st 只有四项，不补的话读 p.st.spa 会拿到 undefined
   （stageMul 本身有兜底，但补上更稳，也方便 UI 遍历） */
function initSt(p){
  if(!p) return;
  if(!p.st) p.st=stZero();
  else Object.keys(STAGE_ZERO).forEach(function(k){ if(typeof p.st[k]!=="number") p.st[k]=0; });
}
function stageStr(n){ n=clamp(n||0,-6,6); return n>0?("+"+n):(""+n); }
function stLabel(k){ return {atk:"攻击",def:"防御",spa:"特攻",spDef:"特防",spd:"速度",crit:"暴击",hit:"命中",eva:"闪避"}[k]||k; }
function spdOf(p){
  if(!p) return 1;
  /* 先手按速度种族值与性格修正判定 */
  var sp=byId(p.sp);
  var v=sp?speOf(sp,p.lv,p.trait,!!p.shiny):40;
  var m=stageMult(p,"spd");
  /* v54：官方 —— **麻痹状态下速度减半**（本作原来麻痹只会概率无法行动，速度毫无影响） */
  if(p.st && p.st.status && p.st.status.k==="para") m*=0.5;
  /* v69：顺风（tailwind）—— 己方场地有顺风时速度翻倍 */
  if(B && p===selfPet() && fldGet("me","tw")) m*=2;
  if(B && p===B.foe && fldGet("foe","tw")) m*=2;
  m*=(p.st&&p.st.slow?0.55:1);        /* 遗留字段，正常恒为 1 */
  if(typeof abSpeedMul==="function") m*=abSpeedMul(p);
  return Math.max(1,Math.round(v*m));
}
function faintPet(p){ p.hp=0; clearStatus(p); }
function _revertTransform(p){
  if(!p || !p.st || !p.st.origSp) return;
  var _orig=p.st.origSp, _origMoves=p.st.origMoves, _origPP=p.st.origPP, _origAb=p.st.origAb;
  p.sp=_orig;
  if(_origAb) p.ability=_origAb;
  delete p.st.origSp; delete p.st.origMoves; delete p.st.origPP; delete p.st.origAb; delete p.st.abOver;
  if(_origMoves && _origMoves.length) p.moves=_origMoves.slice();
  ensureMoves(p);
  p.pp={};
  p.moves.forEach(function(id){
    if(MOVES[id]) p.pp[id]=(_origPP && typeof _origPP[id]==="number") ? _origPP[id] : ppMaxOf(id);
  });
  if(B && p===selfPet()) B.sPP=p.pp;
  if(B && p===B.foe) B.ePP=p.pp;
}
function clearVolatilesOnSwitch(p){
  if(!p) return;
  if(typeof abOnSwitchOut==="function") abOnSwitchOut(p);
  var savedStatus=(p.st && p.st.status) ? p.st.status : null;
  _revertTransform(p);
  p.st=stZero();
  if(savedStatus) p.st.status=savedStatus;
  p.lastMove=null;
}
function clearStatus(p){
  if(!p) return;
  _revertTransform(p);
  p.st=stZero();
  p.lastMove=null;
}
function clearAllStages(){ S.party.concat(S.box).forEach(clearStatus); }
function addStage(p,k,n,isEnemySource,lines){
  initSt(p);
  if(typeof abStageDelta==="function"){
    var sm=abStageDelta(p,k,n,!!isEnemySource);
    if(sm.blocked) return "（"+sm.reason+"）";
    n=sm.delta;
  }
  var old=p.st[k];
  p.st[k]=clamp(old+n,-6,6);
  var d=p.st[k]-old;
  if(d<0 && typeof abAfterStageDrop==="function") abAfterStageDrop(p,d,!!isEnemySource,lines);
  return d===0?"（"+stLabel(k)+"已经到极限了）":(stLabel(k)+" "+stageStr(old)+" → "+stageStr(p.st[k]));
}
function setStatus(p,k,sourceF){
  initSt(p);
  if(p.st.status) return false;
  if(typeof abStatusImmune==="function" && abStatusImmune(p,k)) return false;
  var _ts=fighterTypes(p, byId(p.sp));
  if(k==="burn" && _ts.indexOf("fire")>=0) return false;
  if(k==="para" && _ts.indexOf("elec")>=0) return false;
  if(k==="poison" && (_ts.indexOf("poison")>=0 || _ts.indexOf("steel")>=0)) return false;
  if(k==="freeze" && _ts.indexOf("ice")>=0) return false;
  if(B){
    if(p===selfPet() && fldGet("me","sg")) return false;
    if(p===B.foe && fldGet("foe","sg")) return false;
    var trn=fldTerrain();
    if(trn==="misty") return false;
    if(trn==="elec" && k==="sleep") return false;
  }
  var dur={poison:4,burn:4,para:4,sleep:2,freeze:2,slow:4}[k]||3;
  p.st.status={k:k,t:dur};
  return true;
}
/* ══ v57：官方「附加状态」（volatile status）机制 ══
   这些不占 p.st.status 那个异常状态槽，而是独立叠加在身上的临时标记。
   官方对应：畏缩 flinch · 混乱 confusion · 挑衅 taunt · 定身法 disable · 寄生种子 leech-seed
             束缚 trap · 扎根 ingrain · 恶梦 nightmare · 回复封锁 heal-block · 折磨 torment
             哈欠 yawn · 灭亡之歌 perish-song · 守住 protect · 蓄力 charge · 无属性免疫
   作用范围：一场战斗（clearStatus / stZero 会一并清掉，符合官方"换下即消失"）。
   注意：stZero() 只建 STAGE_KEYS 的键，所以这里读写都用 undefined 判定，不能假设键存在。 */
/* ══ v75 声音与空中 ══
   声音类招式：PokéAPI 的 flags 里**没有** sound 标记，按官方百科的「声音类招式」清单手工建表
   （地狱突刺会让对手 2 回合内无法使用这些招）。
   空中状态：使用飞翔/弹跳/自由落体时进入；只有官方指定的一批招式能打中，其余一律落空；
   击落可以把目标从空中打下来，并打断它正在蓄力的招。 */
var SOUND_MOVES=(function(){
  var a=["叫声","吼叫","唱歌","超音波","刺耳声","打鼾","终焉之歌","灭亡之歌","治愈铃声","黑暗恐慌","吵闹","巨声",
         "金属音","草笛","长嚎","虫鸣","喋喋不休","轮唱","回声","古老之歌","大声咆哮","战吼","魅惑之声",
         "抛下狠话","爆音波","密语","泡影的咏叹调","鳞片噪音","炽魂热舞烈音爆","魂舞烈音爆","破音",
         "诡异咒语","闪焰高歌","龙声鼓舞","魅诱之声","精神噪音"];
  var o={}; a.forEach(function(n){ o[n]=1; }); return o;
})();
var SEMI_INVULN_MOVES={"飞翔":"air","弹跳":"air","自由落体":"air","挖洞":"dig","潜水":"dive","潜灵奇袭":"ghost","暗影潜袭":"ghost"};
/* 能击中「空中状态」的招式（官方：高速星星/起风/打雷/吹飞/龙卷风/冲天拳/击落/暴风/音爆/千箭齐发/剧毒） */
var AIR_HIT=(function(){
  var a=["高速星星","起风","打雷","吹飞","龙卷风","冲天拳","击落","暴风","音爆","千箭齐发","剧毒"];
  var o={}; a.forEach(function(n){ o[n]=1; }); return o;
})();
/* 会让自己飞上天空的招（蓄力期间处于空中状态） */
var AIR_MOVES=(function(){
  var a=["飞翔","弹跳","自由落体"];
  var o={}; a.forEach(function(n){ o[n]=1; }); return o;
})();
/* ══ v79 体重与固定伤害 ══
   体重来自 PokéAPI 的 pokemon.weight（单位 hg = 100g），已按图鉴号注入 SPECIES 的 wt 字段；
   没有数据的用 300hg（30kg）兜底。
   重磅冲撞：**自己**比对手越重威力越大（40/60/80/100/120）
   踢倒：    **对手**越重威力越大（20/40/60/80/100/120） */
function wtOf(sp){ return (sp && sp.wt) ? sp.wt : 300; }
function weightPower(heavy, myW, foeW){
  if(heavy){
    var r = foeW / Math.max(1, myW);
    if(r <= 0.2) return 120;
    if(r <= 0.25) return 100;
    if(r <= 0.33) return 80;
    if(r <= 0.5) return 60;
    return 40;
  }
  var kg = foeW / 10;
  if(kg < 10) return 20;
  if(kg < 25) return 40;
  if(kg < 50) return 60;
  if(kg < 100) return 80;
  if(kg < 200) return 100;
  return 120;
}
function vsSet(p,k,v){ if(p&&p.st) p.st[k]=v; }
/* ══ v69 场地系统（官方 field-effect）══
   每方一块场地：ls=光墙(特殊减半) · rf=反射壁(物理减半) · sg=神秘守护(不被异常)
   tw=顺风(速度翻倍) · lc=幸运咒语(不被暴击) · spikes/sr/ts/web=撒菱/隐形岩/毒菱/黏黏网
   回合数逐回合递减，归零即消失（官方 5 回合 / 顺风 4 回合）。 */
function fldAll(){
  if(!B) return null;
  if(!B.fld) B.fld={me:{},foe:{},weather:null,terrain:null,gf:{}};
  if(!B.fld.gf) B.fld.gf={};
  return B.fld;
}
function fldOf(side){ var a=fldAll(); if(!a) return {}; if(!a[side]) a[side]={}; return a[side]; }
function fldSet(side,k,n){ var f=fldOf(side); f[k]=n; }
function fldGet(side,k){ var f=fldAll(); if(!f||!f[side]) return 0; return f[side][k]||0; }
function fldWeather(){ var a=fldAll(); return (a&&a.weather&&a.weather.t>0)?a.weather.k:null; }
function fldSetWeather(k,n){ var a=fldAll(); if(a) a.weather={k:k,t:n}; }
function fldTerrain(){ var a=fldAll(); return (a&&a.terrain&&a.terrain.t>0)?a.terrain.k:null; }
function fldSetTerrain(k,n){ var a=fldAll(); if(a) a.terrain={k:k,t:n}; }
function fldGlobal(k){ var a=fldAll(); return (a&&a.gf)?(a.gf[k]||0):0; }
function fldSetGlobal(k,n){ var a=fldAll(); if(a) a.gf[k]=n; }
function fldTick(){                                   /* 回合末递减 */
  var a=fldAll(); if(!a) return;
  ['me','foe'].forEach(function(s){
    Object.keys(a[s]||{}).forEach(function(k){
      if(k==='spikes'||k==='sr'||k==='ts'||k==='web') return;   /* 钉子留在场上不递减 */
      a[s][k]--; if(a[s][k]<=0) delete a[s][k];
    });
  });
  if(a.weather){ a.weather.t--; if(a.weather.t<=0) a.weather=null; }
  if(a.terrain){ a.terrain.t--; if(a.terrain.t<=0) a.terrain=null; }
  if(a.gf) Object.keys(a.gf).forEach(function(k){ a.gf[k]--; if(a.gf[k]<=0) delete a.gf[k]; });
}
/* 上场结算：side 为「刚上场的一方」，该方场地上的钉子（由对手此前用 hazard 投放在 side 上）会扎伤刚上场的宝可梦 */
function fldEntry(side,p,lines,isSelf){
  var hz=fldOf(side);
  if(!hz || !p) return;
  var sp=byId(p.sp), name=sp?sp.name:'伙伴';
  var mx=maxHpOf(p), ts=fighterTypes(p,sp);
  var grounded=(typeof abIsGrounded==="function")?abIsGrounded(p,sp):((fldGlobal("gravity")>0) || (ts.indexOf("flying")<0 && !vsGet(p,"magnetRise")));
  var noInd=(typeof abBlocksIndirectDmg==="function")&&abBlocksIndirectDmg(p);
  if(hz.sr && !noInd){
    var srMul=effBattle("rock",sp,p);
    if(srMul>0){
      var d=Math.max(1,Math.round(mx*0.125*srMul));
      hurtFighter(p,d,isSelf);
      lines.push("🪨 隐形岩扎伤了 "+name+"（-"+d+"）！");
    }
  }
  if(hz.spikes && grounded && !noInd){
    var spLv=Math.min(3, hz.spikes|0 || 1);
    var spFrac=spLv===1?0.125:(spLv===2?0.167:0.25);
    var d2=Math.max(1,Math.round(mx*spFrac));
    hurtFighter(p,d2,isSelf);
    lines.push("🔺 撒菱扎伤了 "+name+"（-"+d2+"）！");
  }
  if(hz.ts && grounded){
    if(ts.indexOf("poison")>=0){
      delete hz.ts;
      lines.push("🧪 "+name+" 吸收并清除了己方的毒菱！");
    }else if(setStatus(p,"poison")){
      lines.push("☠️ 毒菱让 "+name+" 中毒了！");
    }
  }
  if(hz.web && grounded){ lines.push("🕸 黏黏网缠住了 "+name+"！"+addStage(p,"spd",-1,true,lines)); }
}
function vsGet(p,k){ return (p&&p.st)?p.st[k]:undefined; }
function vsClear(p,k){ if(p&&p.st) delete p.st[k]; }
/* 统一的对某方造成伤害 / 回复 —— 落到该方**真正的 HP 字段**上
   （玩家 = pet.hp，敌方 = B.ehp；v54 修过这个坑，这里抽出来复用） */
function hurtFighter(p,n,isSelf){
  n=Math.max(1,Math.round(n));
  if(isSelf){ setSelfHp(selfHp()-n); }
  else if(B){ B.ehp=Math.max(0,B.ehp-n); }
  return n;
}
function healFighter(p,n,isSelf){
  n=Math.max(1,Math.round(n));
  if(isSelf){ setSelfHp(selfHp()+n); }
  else if(B){ B.ehp=Math.min(B.emax,B.ehp+n); }
  return n;
}
/* 回复是否被「回复封锁 / 查封」挡住 */
function healBlocked(p){ return !!(vsGet(p,"healBlock")>0 || vsGet(p,"embargo")>0); }
function oppFighterOf(p){ if(!B) return null; return (p===B.foe)?selfPet():B.foe; }
