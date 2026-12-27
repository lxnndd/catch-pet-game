"use strict";
/* SECTION: battle */
function alivePets(){ return S.party.filter(function(p){return p.hp>0;}); }
/* 学习/替换技能弹窗：mode="learn"（到了等级点，必须选一个或放弃）| "edit"（队伍面板自由调整） */
function openLearnDialog(pet, node, mode){
  if(!pet) return;
  ensureMoves(pet);
  mode = mode || "learn";
  var sp = byId(pet.sp);
  var poolKey = (mode === "learn") ? poolKeyOfNode(node) : null;
  var cands;
  if(mode === "learn") cands = poolCandidates(pet, poolKey);
  else {
    /* 自由调整：可用技能 = 所有已解锁池里的技能（含池外已有的） */
    var seen = {};
    cands = [];
    unlockedPoolKeys(pet).forEach(function(k){
      (spPools(sp)[k] || []).forEach(function(id){ if(MOVES[id] && !seen[id]){ seen[id] = 1; cands.push(id); } });
    });
    /* 不在池里的（老存档保留招）也放进来，免得换了就找不回 */
    pet.moves.forEach(function(id){ if(!seen[id]){ seen[id] = 1; cands.push(id); } });
  }
  learnDlg = { pet: pet, node: node, mode: mode, poolKey: poolKey, cands: cands, pick: null };
  $("learn-title").textContent = (mode === "learn")
    ? ("🎓 " + sp.name + " 升到 Lv." + pet.lv + "，可以学新技能了！")
    : ("🔧 调整 " + sp.name + " 的技能");
  $("learn-sub").textContent = (mode === "learn")
    ? ("从下面这座池子里挑 1 个换上（也可以点「放弃」不学）。这只宠最多带 " + SKILL_SLOTS + " 个技能。")
    : ("已解锁的技能都可以自由换上换下（不消耗学习机会）。");
  renderLearnDialog();
  $("panel-learn").classList.remove("hidden");
}
/* ══ v31 技能拖动 ══
   卡片带 data-skill / data-side 两个标记，按住拖动时用 elementFromPoint 找落点。
   用 pointer 事件而不是 HTML5 drag&drop —— 后者在手机上完全不生效。 */
var _skillDrag=null;
function clearDropHi(){
  var ns=document.querySelectorAll(".learn-card.drop-hi");
  for(var i=0;i<ns.length;i++) ns[i].classList.remove("drop-hi");
}
function _hiAt(x,y){
  clearDropHi();
  var el=document.elementFromPoint(x,y);
  var card=(el && el.closest) ? el.closest(".learn-card[data-skill]") : null;
  if(card){ card.classList.add("drop-hi"); return card; }
  /* ══ v87 拖到空白 = 添加 ══
     技能没满时，玩家会想把左边的招"加"进去 —— 这时右侧没有多余的卡片可落，
     原来 _hiAt 返回 null，onUp 直接 return，看起来就是"拖不过来"。
     这里把右侧容器 #learn-cur 也当成合法落点。 */
  var zone=(el && el.closest) ? el.closest("#learn-cur") : null;
  if(zone){ zone.classList.add("drop-hi"); return zone; }
  return null;
}
function bindSkillDrag(el, skillId, side){
  el.setAttribute("data-skill", skillId);
  el.setAttribute("data-side", side);
  el.style.touchAction="none";
  el.addEventListener("pointerdown", function(ev){
    if(el.disabled) return;
    if(ev.button!==undefined && ev.button!==0) return;
    ev.preventDefault();
    var sx=ev.clientX, sy=ev.clientY, ghost=null, moved=false, lastCard=null;
    var onMove=function(e2){
      var dx=e2.clientX-sx, dy=e2.clientY-sy;
      if(!moved){
        if(Math.abs(dx)+Math.abs(dy)<8) return;          /* 8px 以内算点击 */
        moved=true;
        ghost=el.cloneNode(true);
        ghost.className="learn-card dragging-ghost";
        ghost.style.cssText="position:fixed;pointer-events:none;z-index:99999;opacity:.92;width:"+el.offsetWidth+"px;";
        document.body.appendChild(ghost);
        el.classList.add("dragging");
      }
      ghost.style.left=(e2.clientX-el.offsetWidth/2)+"px";
      ghost.style.top=(e2.clientY-22)+"px";
      lastCard=_hiAt(e2.clientX, e2.clientY);
    };
    var onUp=function(e3){
      document.removeEventListener("pointermove",onMove);
      document.removeEventListener("pointerup",onUp);
      document.removeEventListener("pointercancel",onUp);
      el.classList.remove("dragging");
      if(ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
      clearDropHi();
      if(!moved) return;                                  /* 没拖动 → 交给普通 click */
      var card=lastCard || _hiAt(e3.clientX, e3.clientY);
      if(!card) return;
      /* v87：落在右侧容器上时 = 拖到空白处（toId 为空 → 直接添加） */
      var _tSide=card.getAttribute("data-side") || (card.id==="learn-cur" ? "cur" : null);
      var _tId=card.getAttribute("data-skill") || null;
      if(!_tSide) return;
      applySkillDrop(learnDlg, side, skillId, _tSide, _tId);
    };
    document.addEventListener("pointermove",onMove);
    document.addEventListener("pointerup",onUp);
    document.addEventListener("pointercancel",onUp);
  });
}
/* 拖动落点结算：池→槽 = 学会并换上；槽→槽 = 互换位置；槽→池 = 卸下 */
function applySkillDrop(d, fromSide, fromId, toSide, toId){
  if(!d || !d.pet || !fromId) return;
  var pet=d.pet;
  if(fromSide===toSide && fromId===toId) return;
  ensureMoves(pet);
  if(fromSide==="pool" && toSide==="cur"){
    if(!toId){
      /* v87：拖到右侧空白处 —— 技能没满就直接加上 */
      if(pet.moves.indexOf(fromId)>=0){ toast("这个技能已经带着了～"); return; }
      if(pet.moves.length>=SKILL_SLOTS){ toast("技能栏满了（"+SKILL_SLOTS+" 个），拖到某个旧技能上替换它"); return; }
      pet.moves.push(fromId);
    }else{
      if(pet.eggMove && toId===pet.eggMove){ toast("🔒 遗传技能不可替换"); return; }
      var i=pet.moves.indexOf(toId);
      if(i<0) return;
      pet.moves[i]=fromId;                              /* 用新技能顶掉这个槽 */
    }
  } else if(fromSide==="cur" && toSide==="cur"){
    var a=pet.moves.indexOf(fromId), b2=pet.moves.indexOf(toId);
    if(a<0||b2<0) return;
    var tmp=pet.moves[a]; pet.moves[a]=pet.moves[b2]; pet.moves[b2]=tmp;
  } else if(fromSide==="cur" && toSide==="pool"){
    if(pet.eggMove && fromId===pet.eggMove){ toast("🔒 遗传技能不可卸下"); return; }
    if(pet.moves.length<=1){ toast("至少要留一个技能～"); return; }
    var j=pet.moves.indexOf(fromId);
    if(j<0) return;
    pet.moves.splice(j,1);                              /* 卸下，回到左边池子 */
  } else return;
  /* 学习模式下这次调整就用掉了本等级段的学习机会 */
  if(d.mode==="learn" && d.node && (pet.learned||[]).indexOf(d.node)<0){
    pet.learned=(pet.learned||[]).concat([d.node]);
  }
  pet.moves=pet.moves.filter(function(id){ return !!MOVES[id]; });
  syncPP(pet);
  save();
  if(B) renderMoveRow();
  toast("🔧 "+byId(pet.sp).name+"：" + movesOf(pet).map(function(id){ return MOVES[id].name; }).join(" / "));
  if(d.mode==="learn") nextLearnOrClose(); else renderLearnDialog();
}
/* ══ v32：变化技效果补全 ══
   v17 重建招表后只剩 name/type/power/pp/cat/acc 六个字段，buff/debuff/status 全丢了，
   于是所有变化技都是「放了个空炮」。这里按招名精确配一批，再按属性给通用兜底。 */
var MOVE_FX={"吸取":{"drain":0.5},"溶化":{"buff":{"def":2}},"酸液炸弹":{"debuff":{"spDef":2}},"溶解液":{"debuff":{"spDef":1},"statChance":10},"气旋攻击":{"critRate":1},"高速移动":{"buff":{"spd":2}},"空气利刃":{"critRate":1},"空气之刃":{"flinch":0.3},"瞬间失忆":{"buff":{"spDef":2}},"原始之力":{"buff":{"atk":1,"def":1,"spa":1,"spDef":1,"spd":1},"statChance":10},"猛推":{"hits":[2,5]},"惊吓":{"flinch":0.3},"极光束":{"debuff":{"atk":1},"statChance":10},"身体轻量化":{"buff":{"spd":2}},"圆瞳":{"debuff":{"atk":1}},"投球":{"hits":[2,5]},"屏障":{"buff":{"def":2}},"绑紧":{"trap":true},"咬住":{"flinch":0.3},"火焰踢":{"status":{"k":"burn","chance":0.1},"critRate":1},"暴风雪":{"status":{"k":"freeze","chance":0.1}},"泰山压顶":{"status":{"k":"para","chance":0.3}},"骨棒":{"flinch":0.1},"骨棒乱打":{"hits":[2,5]},"骨头回力镖":{"hits":[2,2]},"弹跳":{"status":{"k":"para","chance":0.3}},"泡沫光线":{"debuff":{"spd":1},"statChance":10},"泡沫":{"debuff":{"spd":1},"statChance":10},"虫鸣":{"debuff":{"spDef":1},"statChance":10},"健美":{"buff":{"atk":1,"def":1}},"重踏":{"debuff":{"spd":1}},"种子机关枪":{"hits":[2,5]},"冥想":{"buff":{"spa":1,"spDef":1}},"诱惑":{"debuff":{"spa":2}},"充电光束":{"buff":{"spa":1},"statChance":70},"充电":{"buff":{"spDef":1}},"撒娇":{"debuff":{"atk":2}},"贝壳夹击":{"trap":true},"近身战":{"buff":{"def":-1,"spDef":-1}},"盘蜷":{"buff":{"atk":1,"def":1,"hit":1}},"连续拳":{"hits":[2,5]},"奇异之光":{"confuse":1},"念力":{"confuse":0.1},"缠绕":{"debuff":{"spd":1},"statChance":10},"宇宙力量":{"buff":{"def":1,"spDef":1}},"棉花防守":{"buff":{"def":3}},"棉孢子":{"debuff":{"spd":2}},"蟹钳锤":{"critRate":1},"十字劈":{"critRate":1},"十字毒刃":{"status":{"k":"poison","chance":0.1},"critRate":1},"咬碎":{"debuff":{"def":1},"statChance":20},"撕裂爪":{"debuff":{"def":1},"statChance":50},"恶之波动":{"flinch":0.2},"变圆":{"buff":{"def":1}},"清除浓雾":{"debuff":{"eva":1}},"看穿":{"protect":true},"定身法":{"disable":4},"放电":{"status":{"k":"para","chance":0.3}},"迷昏拳":{"confuse":0.2},"二连击":{"hits":[2,2]},"二连踢":{"hits":[2,2]},"连环巴掌":{"hits":[2,5]},"影子分身":{"buff":{"eva":1}},"龙息":{"status":{"k":"para","chance":0.3}},"龙之舞":{"buff":{"atk":1,"spd":1}},"龙之俯冲":{"flinch":0.2},"吸取拳":{"drain":0.5},"吸取之吻":{"drain":0.75},"食梦":{"drain":0.5},"直冲钻":{"critRate":1},"二连劈":{"hits":[2,2]},"爆裂拳":{"confuse":1},"大地之力":{"debuff":{"spDef":1},"statChance":10},"怪异电波":{"debuff":{"spa":2}},"火花":{"status":{"k":"burn","chance":0.1}},"能量球":{"debuff":{"spDef":1},"statChance":10},"神通力":{"flinch":0.1},"击掌奇袭":{"flinch":1},"假哭":{"debuff":{"spDef":2}},"羽毛舞":{"debuff":{"atk":2}},"大字爆炎":{"status":{"k":"burn","chance":0.1}},"火焰牙":{"status":{"k":"burn","chance":0.1},"flinch":0.1},"火焰拳":{"status":{"k":"burn","chance":0.1}},"火焰旋涡":{"trap":true},"蓄能焰袭":{"buff":{"spd":1}},"火焰轮":{"status":{"k":"burn","chance":0.1}},"喷射火焰":{"status":{"k":"burn","chance":0.1}},"闪焰冲锋":{"status":{"k":"burn","chance":0.1}},"加农光炮":{"debuff":{"spDef":1},"statChance":10},"闪光":{"debuff":{"hit":1}},"吹捧":{"debuff":{"spa":-1},"confuse":1},"鲜花防守":{"debuff":{"def":-1}},"识破":{"noImmune":1},"冷冻干燥":{"status":{"k":"freeze","chance":0.1}},"乱击":{"hits":[2,5]},"乱抓":{"hits":[2,5]},"终极吸取":{"drain":0.5},"大蛇瞪眼":{"status":{"k":"para"}},"草笛":{"status":{"k":"sleep"}},"叫声":{"debuff":{"atk":1}},"生长":{"buff":{"atk":1,"spa":1}},"垃圾射击":{"status":{"k":"poison","chance":0.3}},"臂锤":{"buff":{"spd":-1}},"变硬":{"buff":{"def":1}},"头锤":{"flinch":0.3},"回复封锁":{"healBlock":5},"治愈波动":{"heal":0.5},"爱心印章":{"flinch":0.3},"热风":{"status":{"k":"burn","chance":0.1}},"磨爪":{"buff":{"atk":1,"hit":1}},"长嚎":{"buff":{"atk":1}},"暴风":{"confuse":0.3},"必杀门牙":{"flinch":0.1},"催眠术":{"status":{"k":"sleep"}},"冰冻光束":{"status":{"k":"freeze","chance":0.1}},"冰冻牙":{"status":{"k":"freeze","chance":0.1},"flinch":0.1},"冰冻拳":{"status":{"k":"freeze","chance":0.1}},"冰柱坠击":{"flinch":0.3},"冰锥":{"hits":[2,5]},"冰冻之风":{"debuff":{"spd":1}},"烈火深渊":{"status":{"k":"burn"}},"死缠烂打":{"trap":true},"扎根":{"ingrain":true},"铁壁":{"buff":{"def":2}},"铁头":{"flinch":0.3},"铁尾":{"debuff":{"def":1},"statChance":30},"空手劈":{"critRate":1},"喷烟":{"status":{"k":"burn","chance":0.3}},"叶刃":{"critRate":1},"飞叶风暴":{"buff":{"spa":-2}},"青草搅拌器":{"debuff":{"hit":1},"statChance":50},"吸血":{"drain":0.5},"寄生种子":{"seed":true},"瞪眼":{"debuff":{"def":1}},"舌舔":{"status":{"k":"para","chance":0.3}},"生命水滴":{"heal":0.25},"水流裂破":{"debuff":{"def":1},"statChance":20},"下盘踢":{"debuff":{"spd":1}},"猛扑":{"debuff":{"atk":1}},"磁场操控":{"buff":{"def":1,"spDef":1}},"瑜伽姿势":{"buff":{"atk":1}},"超级吸取":{"drain":0.5},"临别礼物":{"debuff":{"atk":2,"spa":2}},"金属爪":{"buff":{"atk":1},"statChance":10},"金属音":{"debuff":{"spDef":2}},"彗星拳":{"buff":{"atk":1},"statChance":20},"喝牛奶":{"heal":0.5},"变小":{"buff":{"eva":2}},"奇迹之眼":{"noImmune":1},"镜光射击":{"debuff":{"hit":1},"statChance":30},"月亮之力":{"debuff":{"spa":1},"statChance":30},"月光":{"heal":0.5},"晨光":{"heal":0.5},"泥巴炸弹":{"debuff":{"hit":1},"statChance":30},"泥巴射击":{"debuff":{"spd":1}},"掷泥":{"debuff":{"hit":1}},"浊流":{"debuff":{"hit":1},"statChance":30},"诡计":{"buff":{"spa":2}},"暗袭要害":{"critRate":1},"恶梦":{"nightmare":true},"蹭蹭脸颊":{"status":{"k":"para"}},"章鱼桶炮":{"debuff":{"hit":1},"statChance":50},"气味侦测":{"noImmune":1},"奇异之风":{"buff":{"atk":1,"def":1,"spa":1,"spDef":1,"spd":1},"statChance":10},"过热":{"buff":{"spa":-2}},"灭亡之歌":{"perish":true},"飞弹针":{"hits":[2,5]},"和睦相处":{"debuff":{"atk":1}},"嬉闹":{"debuff":{"atk":1},"statChance":10},"剧毒牙":{"status":{"k":"poison","chance":0.5}},"毒瓦斯":{"status":{"k":"poison"}},"毒击":{"status":{"k":"poison","chance":0.3}},"毒粉":{"status":{"k":"poison"}},"毒针":{"status":{"k":"poison","chance":0.3}},"毒尾":{"status":{"k":"poison","chance":0.1},"critRate":1},"细雪":{"status":{"k":"freeze","chance":0.1}},"增强拳":{"buff":{"atk":1}},"守住":{"protect":true},"幻象光线":{"confuse":0.1},"精神强念":{"debuff":{"spDef":1},"statChance":10},"精神利刃":{"critRate":1},"蝶舞":{"buff":{"spa":1,"spDef":1,"spd":1}},"高速旋转":{"buff":{"spd":1}},"飞叶快刀":{"critRate":1},"贝壳刃":{"debuff":{"def":1},"statChance":50},"旋风刀":{"critRate":1},"自我再生":{"heal":0.5},"岩石爆击":{"hits":[2,5]},"岩石打磨":{"buff":{"spd":2}},"岩崩":{"flinch":0.3},"碎岩":{"debuff":{"def":1},"statChance":50},"岩石封锁":{"debuff":{"spd":1}},"回旋踢":{"flinch":0.3},"羽栖":{"heal":0.5},"耕地":{"buff":{"atk":1,"spa":1}},"神圣之火":{"status":{"k":"burn","chance":0.5}},"泼沙":{"debuff":{"hit":1}},"流沙地狱":{"trap":true},"可怕面孔":{"debuff":{"spd":2}},"刺耳声":{"debuff":{"def":2}},"暗影球":{"debuff":{"spDef":1},"statChance":20},"暗影爪":{"critRate":1},"棱角化":{"buff":{"atk":1}},"破壳":{"buff":{"def":-1,"spDef":-1,"atk":2,"spa":2,"spd":2}},"信号光束":{"confuse":0.1},"银色旋风":{"buff":{"atk":1,"def":1,"spa":1,"spDef":1,"spd":1},"statChance":10},"唱歌":{"status":{"k":"sleep"}},"神鸟猛击":{"charge":true},"偷懒":{"heal":0.5},"劈开":{"critRate":1},"催眠粉":{"status":{"k":"sleep"}},"污泥炸弹":{"status":{"k":"poison","chance":0.3}},"污泥波":{"status":{"k":"poison","chance":0.1}},"污泥攻击":{"status":{"k":"poison","chance":0.3}},"浊雾":{"status":{"k":"poison","chance":0.4}},"烟幕":{"debuff":{"hit":1}},"大声咆哮":{"debuff":{"spa":1}},"打鼾":{"flinch":0.3},"电光":{"status":{"k":"para","chance":0.3}},"尖刺加农炮":{"hits":[2,5]},"蘑菇孢子":{"status":{"k":"sleep"}},"疯狂滚压":{"flinch":0.3},"钢翼":{"buff":{"def":1},"statChance":10},"蓄力":{"buff":{"def":1,"spDef":1}},"踩踏":{"flinch":0.3},"尖石攻击":{"critRate":1},"山岚摔":{"critRate":6},"吐丝":{"debuff":{"spd":2}},"虫之抵抗":{"debuff":{"spa":1}},"麻痹粉":{"status":{"k":"para"}},"蛮力":{"buff":{"atk":-1,"def":-1}},"超音波":{"confuse":1},"虚张声势":{"debuff":{"atk":-2},"confuse":1},"吞下":{"heal":0.25},"天使之吻":{"confuse":1},"甜甜香气":{"debuff":{"eva":2}},"剑舞":{"buff":{"atk":2}},"光合作用":{"heal":0.5},"摇尾巴":{"debuff":{"def":1}},"泪眼汪汪":{"debuff":{"atk":1,"spa":1}},"摇晃舞":{"confuse":1},"雷电牙":{"status":{"k":"para","chance":0.1},"flinch":0.1},"雷电拳":{"status":{"k":"para","chance":0.1}},"电击":{"status":{"k":"para","chance":0.1}},"电磁波":{"status":{"k":"para"}},"打雷":{"status":{"k":"para","chance":0.3}},"十万伏特":{"status":{"k":"para","chance":0.1}},"挠痒":{"debuff":{"atk":1,"def":1}},"无理取闹":{"torment":true},"毒丝":{"debuff":{"spd":1},"status":{"k":"poison"}},"剧毒":{"status":{"k":"poison"}},"三连踢":{"hits":[3,3]},"双针":{"status":{"k":"poison","chance":0.2},"hits":[2,2]},"龙卷风":{"flinch":0.2},"毒液陷阱":{"debuff":{"atk":1,"spa":1,"spd":1}},"水之波动":{"confuse":0.2},"攀瀑":{"flinch":0.2},"潮旋":{"trap":true},"鬼火":{"status":{"k":"burn"}},"缩入壳中":{"buff":{"def":1}},"自我激励":{"buff":{"atk":1,"spa":1}},"紧束":{"trap":true},"哈欠":{"yawn":true},"电磁炮":{"status":{"k":"para"}},"意念头锤":{"flinch":0.2},"巨大化":{"buff":{"atk":1,"def":1}},"火箭推进":{"buff":{"spd":2}},"阴谋":{"buff":{"spa":2}},"萤火":{"buff":{"spa":3}},"磷火":{"status":{"k":"burn"}},"恶魔之吻":{"status":{"k":"sleep"}},"黑洞":{"status":{"k":"sleep"}},"冰息":{"status":{"k":"freeze","chance":0.3}},"鬼脸":{"debuff":{"spd":2}},"酸液":{"debuff":{"def":1}},"反击":{"counter":"physical"},"鼓腹":{"bellyDrum":true},"阳光烈焰":{"charge":true},"幽灵潜行":{"charge":true},"暗影潜袭":{"charge":true},"冰球":{"rollout":true},"挑衅":{"taunt":3},"聚气":{"buff":{"crit":2}},"睡觉":{"heal":1,"selfSleep":2},"白雾":{"mist":5},"治愈之愿":{"selfFaint":true,"teamHeal":1},"瞬间移动":{"escape":true},"挺住":{"endure":true},"致命针刺":{"onKO":{"buff":{"atk":3}}},"蛮干":{"endeavor":true},"地球上投":{"fixedDamage":"level"},"黑夜魔影":{"fixedDamage":"level"},"地裂":{"ohko":true},"断头钳":{"ohko":true},"角钻":{"ohko":true},"绝对零度":{"ohko":true},"光墙":{"field":{"k":"ls","n":5,"txt":"🌈 光墙升起，5 回合内特殊伤害减半！"}},"反射壁":{"field":{"k":"rf","n":5,"txt":"🧱 反射壁升起，5 回合内物理伤害减半！"}},"神秘守护":{"field":{"k":"sg","n":5,"txt":"✨ 神秘守护展开，5 回合内不会陷入异常状态！"}},"顺风":{"field":{"k":"tw","n":4,"txt":"💨 顺风吹起，4 回合内速度翻倍！"}},"幸运咒语":{"field":{"k":"lc","n":5,"txt":"🍀 幸运咒语生效，5 回合内不会被击中要害！"}},"撒菱":{"hazard":{"k":"spikes","txt":"🔺 在对手场上撒下了菱！"}},"隐形岩":{"hazard":{"k":"sr","txt":"🪨 在对手场上布下了隐形岩！"}},"毒菱":{"hazard":{"k":"ts","txt":"☠️ 在对手场上撒下了毒菱！"}},"黏黏网":{"hazard":{"k":"web","txt":"🕸 在对手场上布下了黏黏网！"}},"双倍奉还":{"counter":"physical"},"镜面反射":{"counter":"special"},"查封":{"embargo":5},"交换场地":{"swapStages":true},"点穴":{"acuRandom":true},"帮助":{"helping":true},"抢先一步":{"meFirst":true},"日光束":{"charge":true},"飞翔":{"charge":true},"挖洞":{"charge":true},"潜水":{"charge":true},"火箭头锤":{"charge":true},"自由落体":{"charge":true},"掉包":{"blocked":"官方是与对手交换持有道具，本作没有道具系统（招式已占位保留）"},"戏法":{"blocked":"官方是与对手交换持有道具，本作没有道具系统（招式已占位保留）"},"地狱突刺":{"silence":2},"击落":{"breakAir":true},"意念移物":{"telekinesis":3},"三重攻击":{"triStatus":0.2},"滚动":{"rollout":true},"龙之怒":{"fixedDamage":40},"音爆":{"fixedDamage":20},"重磅冲撞":{"weightHeavy":true},"踢倒":{"weightLight":true},"变身":{"transform":true},"嗜睡吸血":{"status":{"k":"sleep","chance":0.15},"drain":0.5},"暴力汲取":{"drain":0.5},"绿色幻境":{"heal":0.5},"阳光护盾":{"protect":true},"液态水环":{"heal":0.5},"践踏之击":{"flinch":0.25},"孢子缠绕":{"debuff":{"spd":1}},"树汁剧毒":{"heal":0.35},"噪音波":{"debuff":{"atk":1,"def":1}},"光之保护":{"buff":{"def":1}},"西瓜皮":{"buff":{"spd":1}},"十分气愤":{"buff":{"atk":1,"spa":1}},"瑜珈之形":{"buff":{"atk":1}},"灵魂链接":{"buff":{"atk":1,"spa":1}},"死亡之音":{"buff":{"atk":1,"spa":1}},"生命虹吸":{"buff":{"atk":1,"spa":1}},"白色雾气":{"buff":{"atk":1,"spa":1}},"雪迷":{"status":{"k":"freeze","chance":0.12}},"螃蟹拳":{"critRate":1},"防御反转":{"heal":0.35},"护盾":{"buff":{"atk":1,"spa":1}},"冰天雪地":{"buff":{"def":1,"spDef":1}},"冰晶结界":{"status":{"k":"freeze","chance":0.12}},"花儿催眠":{"status":{"k":"sleep","chance":0.85}},"藤鞭笞":{"heal":0.5},"御棍击":{"critRate":1},"睡眠刺疼":{"status":{"k":"sleep","chance":0.15}},"豆丁打击":{"heal":0.35},"绿色缠绕":{"status":{"k":"poison","chance":0.2}},"生机勃勃":{"drain":0.5},"冰柱针":{"hits":[2,3]},"祈福":{"buff":{"atk":1,"spa":1}},"骨头棒":{"flinch":0.25},"变方":{"buff":{"atk":1}},"变戏法":{"heal":0.35},"泥攻击":{"status":{"k":"poison","chance":0.2}},"急速":{"buff":{"spd":1}},"高速撞击":{"heal":0.35},"坚韧之力":{"hits":[2,3]},"臭鸡蛋":{"status":{"k":"poison","chance":0.9}},"后发制人":{"buff":{"atk":1,"spa":1}},"狂暴毒毒":{"buff":{"atk":1}},"深度烧伤":{"status":{"k":"burn","chance":0.15}},"烈焰焚烧":{"status":{"k":"burn","chance":0.15}},"爆裂灼烧":{"status":{"k":"burn","chance":0.15},"critRate":1},"火龙术":{"status":{"k":"burn","chance":0.15}},"金属噪音":{"debuff":{"spDef":1}},"大地宽恕":{"protect":true},"折弯勺子":{"debuff":{"def":1}},"冥爪":{"critRate":1},"恶魔诅咒":{"status":{"k":"poison","chance":0.2},"confuse":0.2},"恶魔炸弹":{"critRate":1},"萝卜守护":{"buff":{"atk":1,"spa":1}},"恶魔之盾":{"buff":{"def":1,"spDef":1}},"龙威":{"buff":{"atk":1,"def":1}},"泼蜜快跑":{"heal":0.35},"穿透之眼":{"heal":0.35},"生命抽取":{"debuff":{"def":1}},"三清化土":{"buff":{"atk":1,"spa":1}},"怒气中烧":{"buff":{"atk":1,"spa":1}},"搏命狂暴":{"status":{"k":"burn","chance":0.15},"critRate":1},"狂龙吞噬":{"status":{"k":"burn","chance":0.15}},"火焰护罩":{"protect":true},"冰刺":{"status":{"k":"freeze","chance":0.12}},"冻伤":{"status":{"k":"freeze","chance":0.75}},"龙瞪眼":{"buff":{"atk":1,"spa":1}},"嗜血寒冰":{"status":{"k":"freeze","chance":0.75}},"灭天冰霜":{"status":{"k":"freeze","chance":0.12}},"圣藤控制":{"status":{"k":"sleep","chance":0.85}},"圣藤之光":{"status":{"k":"sleep","chance":0.15}},"圣藤预言":{"status":{"k":"sleep","chance":0.85}},"圣藤之伤":{"status":{"k":"sleep","chance":0.15}},"圣藤之灭":{"status":{"k":"sleep","chance":0.15},"drain":0.5},"冰魄强击":{"status":{"k":"freeze","chance":0.12}},"冰晶护盾":{"protect":true},"极冻吐息":{"status":{"k":"freeze","chance":0.75}},"寒冰裂地":{"status":{"k":"freeze","chance":0.12}},"冰之怒吼":{"status":{"k":"freeze","chance":0.12}},"绿色毒药":{"status":{"k":"poison","chance":0.2}},"死亡之雨":{"status":{"k":"poison","chance":0.2}},"硬化蝎壳":{"protect":true},"剧毒蝎刺":{"status":{"k":"poison","chance":0.2}},"白日做梦":{"buff":{"atk":1,"spa":1}},"巨魔之眼":{"buff":{"atk":1,"spa":1}},"恶魔狂暴":{"buff":{"atk":1}},"嗜血":{"drain":0.5},"圣龙狂斩":{"status":{"k":"burn","chance":0.15}},"神圣庇护":{"heal":0.5},"苍白龙息":{"status":{"k":"freeze","chance":0.12}},"龙之传承":{"heal":0.5},"暗黑咒缚":{"heal":0.5},"极寒冰棺":{"status":{"k":"freeze","chance":0.12}},"飞龙在天":{"buff":{"atk":1,"spa":1}},"青龙玉屏":{"heal":0.5},"鹰眼术":{"buff":{"spd":1,"spa":1}},"不灭之炎":{"buff":{"atk":1}},"狂乱":{"buff":{"atk":1,"spa":1}},"黑翼虎跃":{"buff":{"atk":1}},"虚弱无力":{"buff":{"atk":1,"spa":1}},"毒刃猎杀":{"status":{"k":"poison","chance":0.2}},"远见明察":{"buff":{"atk":1,"spa":1}},"残焰幻影":{"status":{"k":"burn","chance":0.9}},"冰霜龙颜":{"heal":0.5},"霜寒刺骨":{"drain":0.5},"寒冰飓风":{"status":{"k":"freeze","chance":0.12}},"冰川暴雪":{"buff":{"atk":1,"spa":1}},"冰封冷月":{"buff":{"atk":1}},"列王守护":{"heal":0.5},"Dc06圣裁":{"flinch":0.25},"护体石肤":{"buff":{"def":1}},"翻天覆地":{"drain":0.5,"critRate":1},"愤怒铠甲":{"protect":true},"静默打击":{"drain":0.5},"风雷万象":{"heal":0.5},"冰寒露华":{"status":{"k":"freeze","chance":0.12}},"冰凝霜天":{"heal":0.5},"源头活水":{"heal":0.5},"飞燕凌波":{"heal":0.5},"逍遥游":{"protect":true},"水灵动":{"protect":true},"雨飘摇":{"buff":{"atk":1,"spa":1}},"圣灵雪脉":{"heal":0.5},"极冰锥刺":{"status":{"k":"freeze","chance":0.12},"drain":0.5},"幽灵诅咒":{"debuff":{"def":1}},"病入膏肓":{"status":{"k":"poison","chance":0.2}},"尾巴甩甩":{"protect":true},"萌与凶":{"heal":0.5},"尖牙利爪":{"status":{"k":"poison","chance":0.2}},"深红龙息":{"status":{"k":"burn","chance":0.15}},"龙魂本源":{"protect":true},"核能龙吟":{"flinch":0.25,"drain":0.5},"迅捷藤鞭":{"drain":0.5},"筮象":{"buff":{"atk":1,"spa":1}},"探赜":{"flinch":0.25},"断彖":{"heal":0.5},"伤逝":{"status":{"k":"freeze","chance":0.12}},"低温环境":{"debuff":{"def":1}},"冰晶魔镜":{"status":{"k":"freeze","chance":0.75}},"冰封雪":{"status":{"k":"freeze","chance":0.12},"critRate":1},"水冰花":{"status":{"k":"freeze","chance":0.75}},"纯净护盾":{"status":{"k":"sleep","chance":0.85}},"夏日派对":{"heal":0.5},"甜食诱惑":{"protect":true},"暗影突袭":{"status":{"k":"poison","chance":0.2}},"液态化身":{"heal":0.5},"固态化形":{"flinch":0.25,"drain":0.5},"利爪捕捉":{"drain":0.5},"呼魔护卫":{"buff":{"atk":1,"spa":1}},"新月乱舞":{"flinch":0.25},"四翼守护":{"buff":{"atk":1,"spa":1}},"啾来啾去":{"drain":0.5},"连续捉弄":{"buff":{"spa":1}},"烈焰焚":{"protect":true},"天幕清":{"protect":true},"火羽殇":{"status":{"k":"burn","chance":0.15},"drain":0.5},"天羽火舞":{"status":{"k":"burn","chance":0.15},"critRate":1},"魔武气功":{"protect":true},"神拳威慑":{"flinch":0.25,"drain":0.5},"天使光环":{"heal":0.5},"恶魔之拥":{"heal":0.5},"风暴之舞":{"flinch":0.25},"大地之角":{"buff":{"atk":1,"spa":1}},"牛鸣震耳":{"buff":{"spd":1}},"寒蛇幻影":{"buff":{"atk":1,"spa":1}},"紫鼓之律":{"drain":0.5},"星光四射":{"buff":{"atk":1,"spa":1}},"鼓起勇气":{"flinch":0.25},"旺盛精力":{"status":{"k":"sleep","chance":0.15},"hits":[2,3]},"精灵古怪":{"buff":{"atk":1,"spd":1}},"睡眼朦胧":{"status":{"k":"sleep","chance":0.85}},"睡意伪装":{"buff":{"atk":1}},"安枕而卧":{"buff":{"atk":1,"spa":1}},"酣然入睡":{"heal":0.5},"暴雨":{"protect":true},"卷伞连击":{"confuse":0.2},"心如止水":{"heal":0.5},"行云流水":{"status":{"k":"freeze","chance":0.12},"drain":0.5},"魔高一丈":{"heal":0.5},"执明":{"protect":true},"元斗":{"protect":true},"白焰灼心":{"status":{"k":"burn","chance":0.15},"drain":0.5},"斗转参斜":{"status":{"k":"burn","chance":0.9}},"虎刹":{"status":{"k":"poison","chance":0.9}},"怒啸":{"drain":0.5},"圣炎":{"status":{"k":"burn","chance":0.15}},"红莲咆哮":{"status":{"k":"burn","chance":0.15}},"南陆祺光":{"heal":0.5},"珠星垂影":{"status":{"k":"burn","chance":0.15},"flinch":0.25},"鹑火伏辰":{"status":{"k":"burn","chance":0.15},"drain":0.5},"丹羽燎空":{"status":{"k":"burn","chance":0.9}},"荣耀之心":{"protect":true},"振羽威慑":{"protect":true},"净化罡风":{"critRate":1},"百毒不侵":{"heal":0.5},"毒爪突击":{"status":{"k":"poison","chance":0.2}},"吞噬晶球":{"drain":0.5},"凛冬之怒":{"status":{"k":"freeze","chance":0.12}},"冰冷之风":{"status":{"k":"freeze","chance":0.75}},"剑气横秋":{"protect":true},"寒芒出匣":{"drain":0.5,"critRate":1},"幸运星":{"protect":true},"电玩战神":{"protect":true},"森林隐匿":{"heal":0.35},"叶密":{"heal":0.5},"朽化":{"status":{"k":"sleep","chance":0.15}},"涤瑕":{"drain":0.5},"净化之种":{"heal":0.35},"青木脉轮":{"drain":0.5},"春水淙淙":{"drain":0.5},"夏木阴阴":{"drain":0.5},"秋月朗朗":{"drain":0.5},"冬雪霏霏":{"status":{"k":"freeze","chance":0.12},"drain":0.5},"珠流璧转":{"heal":0.5},"白璧衔珠":{"protect":true},"流光溢彩":{"confuse":0.2,"drain":0.5},"力拔千钧":{"buff":{"atk":1,"spd":1}},"青光普照":{"buff":{"atk":1,"def":1,"spa":1,"spDef":1,"spd":1}},"青光万丈":{"heal":0.5},"青龙降魔":{"buff":{"spd":1,"spa":1}},"九九归一":{"heal":0.5}};
/* v57：宝可梦招式名集合 —— fxOf() 用它判断「该招无官方附加效果时就是没有」，不再属性兜底 */
/* v57：宝可梦招式名集合 —— fxOf() 用它判断「该招无官方附加效果时就是没有」，不再属性兜底 */
/* v57：宝可梦招式名集合 —— fxOf() 用它判断「该招无官方附加效果时就是没有」，不再属性兜底 */
/* v57：宝可梦招式名集合 —— fxOf() 用它判断「该招无官方附加效果时就是没有」，不再属性兜底 */
/* v57：宝可梦招式名集合 —— fxOf() 用它判断「该招无官方附加效果时就是没有」，不再属性兜底 */
/* v57：宝可梦招式名集合 —— fxOf() 用它判断「该招无官方附加效果时就是没有」，不再属性兜底 */
/* v57：宝可梦招式名集合 —— fxOf() 用它判断「该招无官方附加效果时就是没有」，不再属性兜底 */
var POKE_MOVES=(function(){ var o={}; ["吸取","溶化","酸液炸弹","溶解液","杂技","点穴","燕返","气旋攻击","您先请","高速移动","空气利刃","空气之刃","交换场地","瞬间失忆","原始之力","水流喷射","水流环","水流尾","猛推","芳香治疗","恶意追击","惊吓","波导弹","极光束","身体轻量化","雪崩","下压踢","圆瞳","投球","屏障","接棒","围攻","打嗝","腹鼓","传递礼物","忍耐","绑紧","咬住","火焰踢","暴风雪","挡路","泰山压顶","骨棒","骨棒乱打","骨头回力镖","弹跳","勇鸟猛攻","劈瓦","盐水","泡沫光线","泡沫","虫咬","虫鸣","健美","重踏","子弹拳","种子机关枪","燃尽","冥想","保护色","诱惑","充电光束","充电","撒娇","逐步击破","巴投","贝壳夹击","清除之烟","近身战","盘蜷","连续拳","复仇","奇异之光","念力","缠绕","纹理２","纹理","仿效","宇宙力量","棉花防守","棉孢子","双倍奉还","渴望","蟹钳锤","十字劈","十字毒刃","咬碎","撕裂爪","诅咒","居合斩","恶之波动","魔法闪耀","变圆","清除浓雾","同命","看穿","挖洞","定身法","魅惑之声","放电","潜水","迷昏拳","舍身冲撞","二连击","二连踢","连环巴掌","影子分身","龙息","龙爪","龙之舞","龙之波动","龙之怒","龙之俯冲","龙尾","吸取拳","吸取之吻","食梦","啄钻","直冲钻","二连劈","爆裂拳","大地之力","地震","回声","怪异电波","炸蛋","电气场地","电球","查封","火花","再来一次","蛮干","挺住","能量球","找伙伴","喷火","大爆炸","神通力","神速","硬撑","妖精之风","击掌奇袭","假哭","点到为止","羽毛舞","出奇一击","佯攻","致命针刺","搏命","大字爆炎","火焰牙","火焰拳","火焰旋涡","地裂","抓狂","烈焰溅射","蓄能焰袭","火焰轮","喷射火焰","闪焰冲锋","加农光炮","闪光","吹捧","投掷","鲜花防守","飞翔","聚气","真气拳","看我嘛","识破","欺诈","冷冻干燥","乱击","连斩","乱抓","预知未来","胃液","终极吸取","终极冲击","大蛇瞪眼","草笛","青草场地","重力","叫声","生长","怨念","防守平分","防守互换","断头钳","垃圾射击","起风","陀螺球","冰雹","臂锤","变硬","黑雾","双刃头锤","头锤","治愈铃声","回复封锁","治愈波动","治愈之愿","爱心印章","热风","重磅冲撞","帮助","祸不单行","觉醒力量","十万马力","飞膝踢","磨爪","角撞","角钻","长嚎","暴风","水炮","破坏光线","强力钻","必杀门牙","巨声","催眠术","冰冻光束","冰冻牙","冰冻拳","冰砾","冰柱坠击","冰锥","冰冻之风","封印","烧尽","烈火深渊","死缠烂打","扎根","等离子浴","铁壁","铁头","铁尾","飞踢","空手劈","拍落","磨砺","珍藏","喷烟","叶刃","飞叶风暴","青草搅拌器","吸血","寄生种子","瞪眼","舌舔","生命水滴","光墙","水流裂破","锁定","踢倒","下盘踢","幸运咒语","猛扑","音速拳","魔法反射","魔法叶","磁铁炸弹","电磁飘浮","磁场操控","震级","抢先一步","黑色目光","瑜伽姿势","超级吸取","百万吨重踢","百万吨重拳","超级角击","临别礼物","金属爪","金属音","彗星拳","挥指","喝牛奶","模仿","心之眼","变小","奇迹之眼","镜面反射","鹦鹉学舌","镜光射击","白雾","薄雾场地","月亮之力","月光","晨光","泥巴炸弹","泥巴射击","掷泥","玩泥巴","浊流","诡计","自然之恩","自然之力","黑夜魔影","暗袭要害","恶梦","蹭蹭脸颊","章鱼桶炮","气味侦测","奇异之风","逆鳞","过热","分担痛楚","以牙还牙","啄","灭亡之歌","落英缤纷","花瓣舞","飞弹针","和睦相处","嬉闹","啄食","剧毒牙","毒瓦斯","毒击","毒粉","毒针","毒尾","拍击","细雪","力量宝石","力量平分","力量互换","力量戏法","增强拳","强力鞭打","礼物","守住","幻象光线","自我暗示","精神强念","精神利刃","精神转移","屏障猛攻","精神冲击","精神击破","精神波","惩罚","追打","延后","电光一闪","快速防守","蝶舞","愤怒之拳","愤怒粉","愤怒","求雨","高速旋转","飞叶快刀","贝壳刃","旋风刀","自我再生","回收利用","镜面属性","反射壁","焕然一新","睡觉","报仇","报复","起死回生","吼叫","岩石爆击","岩石打磨","岩崩","碎岩","落石","岩石封锁","扮演","回旋踢","滚动","羽栖","耕地","轮唱","神圣之火","神秘守护","泼沙","流沙地狱","沙暴","可怕面孔","抓","刺耳声","种子炸弹","地球上投","自爆","暗影球","暗影爪","暗影拳","影子偷袭","棱角化","绝对零度","破壳","电击波","信号光束","银色旋风","唱歌","写生","火箭头锤","神鸟猛击","自由落体","冲天拳","偷懒","摔打","劈开","催眠粉","梦话","污泥炸弹","污泥波","污泥攻击","击落","修长之角","浊雾","烟幕","大声咆哮","抢夺","打鼾","雪景","浸水","日光束","音爆","电光","蛛网","尖刺加农炮","撒菱","喷出","怨恨","跃起","蘑菇孢子","聚光灯","隐形岩","疯狂滚压","钢翼","黏黏网","蓄力","踩踏","跺脚","尖石攻击","辅助力量","山岚摔","怪力","吐丝","虫之抵抗","麻痹粉","地狱翻滚","替身","突袭","大晴天","愤怒门牙","蛮力","超音波","冲浪","虚张声势","吞下","天使之吻","甜甜香气","高速星星","掉包","剑舞","同步干扰","光合作用","撞击","摇尾巴","顺风","猛撞","挑衅","泪眼汪汪","摇晃舞","意念移物","瞬间移动","大闹一番","地狱突刺","雷电牙","雷电拳","电击","电磁波","打雷","十万伏特","挠痒","无理取闹","毒菱","毒丝","剧毒","变身","三重攻击","戏法","三连踢","王牌","双光束","双针","龙卷风","急速折返","吵闹","真空波","毒液陷阱","毒液冲击","夹住","藤鞭","借力摔","唤醒巴掌","水枪","水之波动","玩水","攀瀑","波动冲","气象球","潮旋","吹飞","广域防守","疯狂伏特","鬼火","翅膀攻击","祈愿","缩入壳中","奇妙空间","木槌","自我激励","烦恼种子","紧束","绞紧","十字剪","哈欠","电磁炮","意念头锤"].forEach(function(n){ o[n]=1; }); return o; })();
/* v57：官方先制度（priority ≠ 0 的招式）—— 出手顺序先比它、再比速度 */
var MOVE_PRI={"mv235":2,"mv406":1,"mv387":-4,"mv398":1,"mv265":1,"mv352":1,"mv565":-6,"mv90":-5,"mv419":4,"mv394":-6,"mv370":4,"mv226":2,"mv45":3,"mv115":2,"mv353":-3,"mv431":2,"mv129":5,"mv294":1,"mv439":1,"mv248":1,"mv404":4,"mv338":-5,"mv36":4,"mv83":1,"mv175":3,"mv56":2,"mv254":-4,"mv224":-6,"mv435":1,"mv512":4,"mv647":3,"mv89":1,"mv232":-6,"mv384":1,"mv247":-1,"mv53":-6,"mv348":3};
/* ══ v108：全库招式大体检修复（消除别名失效 / 0 威力刮痧 / 空变化技）══ */
(function(){
  function pMv(id, patch){ if(MOVES[id]) Object.assign(MOVES[id], patch); }
  function pFx(names, fx){ (Array.isArray(names)?names:[names]).forEach(function(n){ MOVE_FX[n]=Object.assign({}, fx); }); }
  /* 1. 修复别名失效条目与假禁用 */
  ["巨大化","火箭推进","阴谋","恶魔之吻","黑洞","冰息","鬼脸","酸液","鼓腹","幽灵潜行"].forEach(function(k){ delete MOVE_FX[k]; });
  pFx("腹鼓", {bellyDrum:true});
  pFx("暗黑洞", {status:{k:"sleep"}});
  pFx("潜灵奇袭", {charge:true});
  pFx(["戏法","掉包"], {swapStages:true, debuff:{spd:1}});
  /* 2. 修复分类/0威力物理与特殊招式（宝可梦 20 招 + 洛克 23 招） */
  pMv("mv557", {cat:"物理"});
  pMv("mv182", {power:80});
  pMv("mv305", {power:75});
  pFx("自然之恩", {triStatus:0.2});
  pFx("投掷", {flinch:0.3});
  pFx("高温重压", {weightHeavy:true});
  pFx(["愤怒门牙","自然之怒"], {halfHp:true});
  pFx("打草结", {weightLight:true});
  pFx("陀螺球", {gyroBall:true});
  pFx("电球", {electroBall:true});
  pFx(["抓狂","起死回生","回光返照","逆袭"], {lowHpPower:true});
  pFx("绞紧", {foeHpPower:true});
  pFx("搏命", {finalGambit:true});
  pFx(["精神波","精神波动"], {psywave:true});
  pFx(["惩罚","惩罚之术"], {punishment:true});
  pFx("王牌", {trumpCard:true});
  pFx("震级", {magnitude:true});
  pFx("围攻", {beatUp:true});
  pFx("礼物", {present:true});
  pFx("喷出", {spitUp:true});
  pFx("忍耐", {bide:true});
  pFx("蓄力", {buff:{def:1,spDef:1}, stock:true});
  /* 洛克 0 威力攻击招补正 */
  pFx("一击必杀", {ohko:true});
  pFx("音速波动", {fixedDamage:40});
  pFx("过肩摔", {weightLight:true});
  pFx("幽灵镜", {counter:"special"});
  pMv("mv787", {power:55}); pFx("火焰漩涡", {trap:true, status:{k:"burn",chance:0.2}});
  pMv("mv1021", {power:65}); pFx("幽灵缠绕", {trap:true});
  pMv("mv797", {power:70}); pFx("挣脱", {clearBind:true});
  pMv("mv1014", {power:75}); pFx("破解术", {breakWalls:true});
  pMv("mv781", {power:80});
  pMv("mv843", {power:75});
  pMv("mv878", {power:95}); pFx("山崩地裂", {flinch:0.2});
  pMv("mv930", {power:85}); pFx("口吐冰莲", {status:{k:"freeze",chance:0.15}});
  pMv("mv958", {power:70}); pFx("冰果冻", {status:{k:"freeze",chance:0.25}});
  pMv("mv968", {power:85}); pFx("裂光辐射", {debuff:{spDef:1},statChance:30});
  pMv("mv987", {power:75});
  pMv("mv1005", {power:85}); pFx("深渊之伤", {status:{k:"freeze",chance:0.2}});
  pMv("mv1027-2", {power:80});
  pMv("mv1036-2", {power:80});
  pMv("mv1063-2", {power:80}); pFx("幽冥火", {status:{k:"burn",chance:0.3}});
  /* 3. 天气、场地与全局房间/场地效果 */
  pFx("大晴天", {weather:{k:"sun",n:5,txt:"☀️ 阳光变得烈日炎炎！（5 回合内火系伤害 ×1.5，水系伤害减半）"}});
  pFx("求雨", {weather:{k:"rain",n:5,txt:"🌧️ 天空降下大雨！（5 回合内水系伤害 ×1.5，火系伤害减半）"}});
  pFx("沙暴", {weather:{k:"sand",n:5,txt:"🏜️ 狂风卷起沙暴！（5 回合内岩石特防提升，非岩/地/钢每回合受沙暴伤害）"}});
  pFx("冰雹", {weather:{k:"hail",n:5,txt:"🧊 天空飘下冰雹！（5 回合内非冰属性每回合受冰雹伤害）"}});
  pFx("雪景", {weather:{k:"snow",n:5,txt:"❄️ 空中飘起大雪！（5 回合内冰属性防御 ×1.5）"}});
  pFx("电气场地", {terrain:{k:"elec",n:5,txt:"⚡ 脚下展开电气场地！（5 回合内电系伤害 ×1.3 且双方不会陷入睡眠）"}});
  pFx("青草场地", {terrain:{k:"grass",n:5,txt:"🌿 脚下铺满青草场地！（5 回合内草系伤害 ×1.3 且每回合双方回血）"}});
  pFx("薄雾场地", {terrain:{k:"misty",n:5,txt:"🌸 场地上笼罩着薄雾场地！（5 回合内不会陷入异常状态，龙系伤害减半）"}});
  pFx("重力", {gField:{k:"gravity",n:5,txt:"🌌 场上的重力增强了！（5 回合内命中率提升，飞行系也可被地面招式击中）"}});
  pFx("奇妙空间", {gField:{k:"wonderRoom",n:5,txt:"🔮 奇妙空间展开！（5 回合内双方防御与特防互换计算）"}});
  pFx("玩泥巴", {gField:{k:"mudSport",n:5,txt:"🟤 到处溅满泥巴！（5 回合内电属性招式威力减半）"}});
  pFx("玩水", {gField:{k:"waterSport",n:5,txt:"💧 到处洒满水花！（5 回合内火属性招式威力减半）"}});
  pFx("等离子浴", {gField:{k:"ionDeluge",n:5,txt:"⚡ 等离子粒子充斥战场！（5 回合内一般属性攻击变成电属性）"}});
  /* 4. 单打核心变化技实装 */
  pFx("替身", {substitute:true});
  pFx("黑雾", {haze:true});
  pFx("再来一次", {encore:3});
  pFx("同命", {destinyBond:true});
  pFx("祈愿", {wish:2});
  pFx("水流环", {aquaRing:true});
  pFx("诅咒", {curse:true});
  pFx(["芳香治疗","治愈铃声"], {aromatherapy:true});
  pFx("焕然一新", {refresh:true});
  pFx("分担痛楚", {painSplit:true});
  pFx(["吹飞","吼叫"], {phaze:true});
  pFx("接棒", {batonPass:true});
  pFx("梦话", {sleepTalk:true});
  pFx("挥指", {metronome:true});
  pFx(["鹦鹉学舌","仿效","模仿","写生"], {copyMove:true});
  pFx("自然之力", {naturePower:true});
  pFx(["魔法反射","抢夺"], {magicCoat:true});
  pFx("电磁飘浮", {magnetRise:5});
  pFx(["锁定","心之眼"], {lockOn:2});
  pFx("磨砺", {laserFocus:2});
  pFx("自我暗示", {psychUp:true});
  pFx("力量互换", {swapAtk:true});
  pFx("防守互换", {swapDef:true});
  pFx("力量平分", {splitAtk:true});
  pFx("防守平分", {splitDef:true});
  pFx("力量戏法", {powerTrick:true});
  pFx("封印", {imprison:true});
  pFx("怨念", {grudge:true});
  pFx("怨恨", {spite:4});
  pFx("精神转移", {psychoShift:true});
  pFx(["黑色目光","挡路","蛛网"], {meanLook:true});
  pFx("浸水", {soak:true});
  pFx(["保护色","镜面属性","纹理","纹理２"], {typeShift:true});
  pFx("跃起", {buff:{eva:1}});
  /* 5. 双打/特性/道具变化技单打适配 */
  pFx(["快速防守","广域防守"], {protect:true});
  pFx(["愤怒粉","看我嘛","聚光灯"], {buff:{def:1}, debuff:{hit:1}});
  pFx("您先请", {buff:{spd:2}});
  pFx("延后", {debuff:{spd:2}});
  pFx("烦恼种子", {debuff:{spDef:1}, taunt:2});
  pFx("胃液", {debuff:{atk:1, spa:1}, gastroAcid:true});
  pFx(["扮演","找伙伴"], {psychUp:true, buff:{spa:1}});
  pFx("回收利用", {restorePP:3, heal:0.2});
  pFx("传递礼物", {debuff:{spd:1, hit:1}});
  /* 6. v1.5.0 全量补齐：自爆/反伤/破墙/折返/留1HP/扫钉/必中/蓄力等 */
  ["大爆炸","自爆","玉石俱碎"].forEach(function(n){ MOVE_FX[n]=Object.assign({}, MOVE_FX[n]||{}, {selfFaint:true}); });
  MOVE_FX["临别礼物"]=Object.assign({}, MOVE_FX["临别礼物"]||{}, {selfFaint:true});
  ["舍身冲撞","勇鸟猛攻","闪焰冲锋","木槌","疯狂伏特","波动冲"].forEach(function(n){ MOVE_FX[n]=Object.assign({}, MOVE_FX[n]||{}, {recoil:0.33}); });
  MOVE_FX["双刃头锤"]=Object.assign({}, MOVE_FX["双刃头锤"]||{}, {recoil:0.5});
  ["猛撞","地狱翻滚","飞膝踢","飞踢"].forEach(function(n){ MOVE_FX[n]=Object.assign({}, MOVE_FX[n]||{}, {recoil:0.25}); });
  pFx("点到为止", {falseSwipe:true});
  pFx("劈瓦", {breakWalls:true});
  pFx("清除之烟", {clearTargetStages:true, alwaysHit:true});
  pFx(["精神冲击","精神击破"], {psyshock:true});
  pFx("欺诈", {foulPlay:true});
  pFx(["急速折返","伏特替换","快速折返"], {pivot:true});
  pFx(["龙尾","巴投"], {phaze:true});
  MOVE_FX["高速旋转"]=Object.assign({}, MOVE_FX["高速旋转"]||{}, {buff:{spd:1}, clearHazards:"me", clearBind:true});
  MOVE_FX["清除浓雾"]=Object.assign({}, MOVE_FX["清除浓雾"]||{}, {debuff:{eva:1}, clearHazards:"all", breakWalls:true});
  pFx("山岚摔", {alwaysCrit:true});
  MOVE_FX["食梦"]=Object.assign({}, MOVE_FX["食梦"]||{}, {requireSleep:true});
  MOVE_FX["击掌奇袭"]=Object.assign({}, MOVE_FX["击掌奇袭"]||{}, {firstTurnOnly:true});
  MOVE_FX["弹跳"]=Object.assign({}, MOVE_FX["弹跳"]||{}, {charge:true});
  pFx("鲜花防守", {buff:{def:1}});
  ["高速星星","燕返","魅惑之声","修长之角","波导弹","魔法叶","电击波","暗影拳"].forEach(function(n){
    MOVE_FX[n]=Object.assign({}, MOVE_FX[n]||{}, {alwaysHit:true});
  });
})();
;
;
;
;
;
;

/* 按属性兜底：招表里没配到的变化技，也让它有实际作用 */
var FX_BY_TYPE={
  fire:{status:{k:"burn",chance:0.5}}, poison:{status:{k:"poison",chance:0.6}}, elec:{status:{k:"para",chance:0.5}},
  ice:{status:{k:"freeze",chance:0.25}}, psychic:{debuff:{atk:1}}, dark:{debuff:{def:1}}, ghost:{debuff:{spd:1}},
  fight:{buff:{atk:1}}, steel:{buff:{def:1}}, flying:{buff:{spd:1}}, ground:{debuff:{spd:1}},
  rock:{buff:{def:1}}, bug:{debuff:{spd:1}}, grass:{buff:{def:1}}, water:{buff:{def:1}}, dragon:{buff:{atk:1}}, fairy:{debuff:{atk:1}}
};
function fxOf(mv){
  if(!mv) return null;
  var exact=MOVE_FX[mv.name];
  if(exact) return exact;
  if(typeof POKE_MOVES!=="undefined" && POKE_MOVES[mv.name]) return null;
  if(mv.cat==="变化") return FX_BY_TYPE[mv.type] || {buff:{def:1}};
  return null;
}
/* ══ v41：长按技能看介绍 ══
   内容 = 官方中文描述（MOVES[id].desc，519 个招式有）+ 本作实际效果（由 fxOf 反推，两者可能不同） */
/* ══ v55：招式效果文案要区分三种情况，否则玩家会莫名其妙 ══
     ① MOVE_FX 里有精确条目 → 直接说效果；若官方机制本作没实现（FX_APPROX），补一句"本作以这个效果近似"
     ② 没有精确条目、走了**属性兜底**（FX_BY_TYPE）→ 明确标注"按属性给的兜底效果"
        （用户看到「挑衅」显示「对手 防御 -1」就是这一种：官方挑衅是"3 回合内只能使出攻击招式"，
          本作没有这个机制，于是恶系变化技的兜底给它降了防御）
     ③ 连兜底都没有 → 攻击招说"直接造成伤害"，变化技说"暂无附加效果"
   提示框里的标题也从「本作效果」改成「游戏内效果」—— 原来的说法太费解。 */
/* ══ v71 效果描述 ══
   用户要求：不再单独显示「游戏内效果：」那一行，而是把效果**写进招式的介绍里**、并且写详细。
   官方机制在 v57~v70 已基本补齐，所以这里不再需要「未实现 / 近似」之类的括号说明。
   输出用自然语言（"自身攻击提升 1 级"而不是"自身 攻击 +1"）。 */
function _fieldTxt(k,n){
  return {ls:"5 回合内受到的特殊伤害减半",rf:"5 回合内受到的物理伤害减半",
          sg:"5 回合内不会陷入异常状态",tw:"4 回合内自身速度翻倍",
          lc:"5 回合内不会被击中要害"}[k] || ("场地效果 "+n+" 回合");
}
function _hazardTxt(k){
  return {spikes:"在对手场上撒菱：对手上场时受伤",
          sr:"在对手场上布隐形岩：对手上场时受伤更重",
          ts:"在对手场上撒毒菱：对手上场时中毒",
          web:"在对手场上布黏黏网：对手上场时速度下降"}[k] || "在对手场上布置陷阱";
}
function moveEffectText(mid){
  var mv=MOVES[mid]; if(!mv) return "";
  var fx=fxOf(mv);
  function body(f){
    var p=[], i;
    if(f.buff) Object.keys(f.buff).forEach(function(k){
      var v=f.buff[k];
      p.push("自身"+stLabel(k)+(v>0?("提升 "+v+" 级"):("下降 "+(-v)+" 级")));
    });
    if(f.debuff) Object.keys(f.debuff).forEach(function(k){
      var v=f.debuff[k];
      p.push(v<0?("使对手"+stLabel(k)+"提升 "+(-v)+" 级"):("对手"+stLabel(k)+"下降 "+v+" 级"));
    });
    if(f.status && f.status.k) p.push((f.status.chance?(Math.round(f.status.chance*100)+"% 概率令"):"令")+"对手陷入"+STATUS_NAME[f.status.k]);
    if(f.heal) p.push("回复自身最大 HP 的 "+Math.round(f.heal*100)+"%");
    if(f.drain) p.push("吸收所造成伤害的 "+Math.round(f.drain*100)+"% 来回复自身");
    if(f.flinch) p.push(Math.round(f.flinch*100)+"% 概率让对手畏缩而无法行动");
    if(f.confuse) p.push((f.confuse>=1?"":Math.round(f.confuse*100)+"% 概率")+"令对手陷入混乱");
    if(f.taunt) p.push("令对手在 "+f.taunt+" 回合内只能使用攻击招式");
    if(f.disable) p.push("封住对手最近使用的招式，持续 "+f.disable+" 回合");
    if(f.seed) p.push("在对手身上种下寄生种子，每回合吸取它的体力");
    if(f.trap) p.push("束缚住对手，每回合持续造成伤害");
    if(f.ingrain) p.push("扎根于地面，每回合回复自身体力");
    if(f.nightmare) p.push("让睡眠中的对手被恶梦折磨");
    if(f.healBlock) p.push("封锁对手的回复手段，持续 "+f.healBlock+" 回合");
    if(f.torment) p.push("让对手无法连续使用同一招");
    if(f.yawn) p.push("让对手昏昏欲睡，下回合陷入睡眠");
    if(f.perish) p.push("响起灭亡之歌，3 回合后双方一起倒下");
    if(f.protect) p.push("撑起保护罩，完全挡下对手本回合的攻击");
    if(f.noImmune) p.push("看穿对手，本回合无视其属性免疫");
    if(f.mist) p.push("升起白雾，"+f.mist+" 回合内自身能力不会被对手降低");
    if(f.selfSleep) p.push("自身陷入睡眠 "+f.selfSleep+" 回合");
    if(f.selfFaint) p.push("自身倒下");
    if(f.teamHeal) p.push("全队回复体力");
    if(f.field) p.push(_fieldTxt(f.field.k,f.field.n));
    if(f.hazard) p.push(_hazardTxt(f.hazard.k));
    if(f.counter) p.push("把上一次受到的"+(f.counter==="physical"?"物理":"特殊")+"伤害以 2 倍奉还给对手");
    if(f.charge) p.push("第一回合蓄力，第二回合才发动攻击");
    if(f.bellyDrum) p.push("HP 减半，换取攻击提升到极限");
    if(f.embargo) p.push("查封对手，"+f.embargo+" 回合内它无法使用道具");
    if(f.swapStages) p.push("互换双方的能力变化");
    if(f.acuRandom) p.push("随机大幅提升自身的一项能力");
    if(f.helping) p.push("本回合造成的伤害提升 50%");
    if(f.meFirst) p.push("抢先模仿对手刚使用过的招式");
    if(f.fixedDamage) p.push((f.fixedDamage==="level") ? "造成的伤害固定等于自身等级" : ("造成固定 "+f.fixedDamage+" 点伤害"));
    if(f.weightHeavy) p.push("威力随双方体重变化：自己比对手越重，威力越大（40~120）");
    if(f.weightLight) p.push("威力随对手体重变化：对手越重，威力越大（20~120）");
    if(f.endeavor) p.push("把对手的 HP 拉低到与自己当前 HP 相同");
    if(f.ohko) p.push("30% 概率一击必杀（命中即令对手倒下）");
    if(f.onKO) p.push("若用这招击倒对手，自身攻击将大幅提升");
    if(f.endure) p.push("受到致命伤害时至少留下 1 HP");
    if(f.hits) p.push("连续攻击 "+f.hits[0]+"~"+f.hits[1]+" 次");
    if(f.critRate) p.push("容易击中要害");
    if(f.weather) p.push(f.weather.txt.replace(/^[^\u4e00-\u9fa5]+/,""));
    if(f.terrain) p.push(f.terrain.txt.replace(/^[^\u4e00-\u9fa5]+/,""));
    if(f.gField) p.push(f.gField.txt.replace(/^[^\u4e00-\u9fa5]+/,""));
    if(f.halfHp) p.push("将对手当前 HP 削减一半");
    if(f.gyroBall) p.push("自身速度比对手越慢，招式威力越大（最高 150）");
    if(f.electroBall) p.push("自身速度比对手越快，招式威力越大（40~150）");
    if(f.lowHpPower) p.push("自身剩余 HP 比例越低，威力越大（20~200）");
    if(f.foeHpPower) p.push("对手剩余 HP 比例越高，威力越大（最高 120）");
    if(f.finalGambit) p.push("造成与自身当前 HP 相等的伤害，使用后自身倒下");
    if(f.psywave) p.push("造成随机波幅固定伤害（自身等级的 0.5~1.5 倍）");
    if(f.punishment) p.push("对手提升的能力越多，威力越大（60~200）");
    if(f.trumpCard) p.push("剩余 PP 越少，威力越大（40~200）");
    if(f.magnitude) p.push("随机引发 4~10 级地震攻击（威力 10~150）");
    if(f.beatUp) p.push("号召同行未倒下的伙伴接连发起连击");
    if(f.present) p.push("随机投出威力 40~120 的炸弹或小概率帮对手回血");
    if(f.spitUp) p.push("释放蓄力积攒的能量，蓄力越多威力越强");
    if(f.bide) p.push("本回合忍耐蓄力，下回合以受到伤害的 2 倍反击");
    if(f.clearBind) p.push("攻击的同时解除身上的束缚与寄生种子");
    if(f.breakWalls) p.push("击碎对手场上的光墙与反射壁后再攻击");
    if(f.substitute) p.push("消耗 1/4 最大 HP 制造替身，代为承受伤害与异常");
    if(f.haze) p.push("重置场上双方的全部能力等级变化");
    if(f.encore) p.push("令对手 "+f.encore+" 回合内只能重复使用刚才的招式");
    if(f.destinyBond) p.push("若在下次行动前被对手击倒，拉上对手一起倒下");
    if(f.wish) p.push("许愿并在 2 回合后回复自身一半最大 HP");
    if(f.aquaRing) p.push("披上水流环，每回合回复 1/16 最大 HP");
    if(f.curse) p.push("幽灵系扣半血给对手下诅咒每回合扣 1/4 血；非幽灵系降速升攻防");
    if(f.aromatherapy) p.push("治愈我方全队的异常状态");
    if(f.refresh) p.push("立刻治愈自身的中毒、麻痹、灼伤等异常状态");
    if(f.painSplit) p.push("将双方当前 HP 平均分摊");
    if(f.phaze) p.push("吹飞/逼退对手：野战直接结束战斗，对战则强制换人或清零强化");
    if(f.batonPass) p.push("替换队友上场，并把自身当前的能力提升接力传递下去");
    if(f.sleepTalk) p.push("即使处于睡眠中也能发动，随机使出自己会的一招");
    if(f.metronome) p.push("摇动手指，从全库中随机发动一个真实招式");
    if(f.copyMove) p.push("模仿或抢先复制对手最近使用过的招式");
    if(f.naturePower) p.push("借用自然之力，依地形发动对应属性强力攻击");
    if(f.magicCoat) p.push("本回合反弹或夺取对手施放的变化招式");
    if(f.magnetRise) p.push(f.magnetRise+" 回合内浮在空中，免疫地面系攻击");
    if(f.lockOn) p.push("锁定目标，使下次攻击必中");
    if(f.laserFocus) p.push("磨砺精神，下一次攻击必定击中要害");
    if(f.psychUp) p.push("复制对手当前的全部能力等级变化");
    if(f.swapAtk) p.push("互换双方的攻击与特攻等级变化");
    if(f.swapDef) p.push("互换双方的防御与特防等级变化");
    if(f.splitAtk) p.push("将双方的攻击与特攻变化平均分摊");
    if(f.splitDef) p.push("将双方的防御与特防变化平均分摊");
    if(f.powerTrick) p.push("将自身的攻击与防御互换计算");
    if(f.imprison) p.push("封印对手与自己相同的招式，令其无法使用");
    if(f.grudge) p.push("若被击倒，清空对手最后一招的剩余 PP");
    if(f.spite) p.push("削减对手最近使用招式的 "+f.spite+" 点 PP");
    if(f.psychoShift) p.push("把自身的异常状态转移给对手并治愈自己");
    if(f.meanLook) p.push("威慑盯住对手并降低其闪避与速度");
    if(f.soak) p.push("把水泼向对手，使其属性变为纯水系");
    if(f.typeShift) p.push("转变自身属性并小幅提升对应能力");
    if(f.escape) p.push("野生遇敌立刻脱离战斗，对局中回复体力并提升闪避");
    if(f.restorePP) p.push("恢复招式 "+f.restorePP+" 点 PP");
    if(f.telekinesis) p.push("令对手浮在空中 "+f.telekinesis+" 回合，我方招式必定命中");
    if(f.silence) p.push("封住对手声音，"+f.silence+" 回合内无法使用声音类招式");
    if(f.breakAir) p.push("把空中的目标击落并打断蓄力");
    if(f.stock) p.push("积攒一层能量，提高后续喷出的威力");
    if(f.transform) p.push("变身成对手的样子，复制属性、能力与招式");
    if(f.rollout) p.push("连续滚动攻击，最多 5 回合且每次威力翻倍");
    if(f.triStatus) p.push(Math.round(f.triStatus*100)+"% 概率随机令对手陷入灼伤、麻痹或冰冻");
    if(f.recoil) p.push("自身承受造成伤害的 "+Math.round(f.recoil*100)+"% 反伤");
    if(f.falseSwipe) p.push("手下留情，至少给对手留下 1 HP");
    if(f.pivot) p.push("攻击后与后备伙伴替换");
    if(f.clearHazards==="all") p.push("清除场上双方的钉子与场地陷阱");
    else if(f.clearHazards==="me") p.push("清除我方场上的钉子与场地陷阱");
    if(f.psyshock) p.push("用特攻计算，但打击对手的物理防御");
    if(f.foulPlay) p.push("借用对手的攻击力进行计算");
    if(f.clearTargetStages) p.push("将对手的能力变化重置为 0");
    if(f.alwaysCrit) p.push("必定击中要害");
    if(f.alwaysHit) p.push("无视命中与闪避，必定命中");
    if(f.firstTurnOnly) p.push("仅在出场后的首回合可以成功发动");
    if(f.requireSleep) p.push("仅对处于睡眠状态的对手有效");
    if(f.statChance && f.statChance<100) p.push("（上述能力变化有 "+f.statChance+"% 概率触发）");
    return p;
  }
  if(!fx) return mv.power ? ("造成 "+mv.power+" 威力伤害") : "";
  var arr=body(fx);
  if(!arr.length) return mv.power ? ("造成 "+mv.power+" 威力伤害") : "";
  return arr.join("；")+"。";
}
var _miTimer=null, _miClose=null, _miHover=false;
function hideMoveInfo(){
  _miHover=false;
  var el=$("move-info"); if(el) el.classList.add("hidden");
  if(_miTimer){ clearTimeout(_miTimer); _miTimer=null; }
  if(_miClose){ document.removeEventListener("pointerdown", _miClose, true); _miClose=null; }
}
function showMoveInfo(mid, anchorEl, fromHover){
  var mv=MOVES[mid]; if(!mv) return;
  var el=$("move-info"); if(!el) return;
  el.textContent="";
  var h=document.createElement("div"); h.className="mi-top";
  var tg=document.createElement("span"); tg.className="type-tag"+(mv.type!=="nor"?" t-"+mv.type:"");
  tg.textContent=TYPE_NAME[mv.type]||mv.type;
  var nm=document.createElement("b"); nm.textContent=mv.name;
  h.appendChild(tg); h.appendChild(nm); el.appendChild(h);
  var sub=document.createElement("div"); sub.className="mi-sub";
  sub.textContent=(mv.power?("威力 "+mv.power):"变化技")+(mv.cat?(" · "+mv.cat):"")+" · PP "+ppMaxOf(mid)+(mv.acc?(" · 命中 "+mv.acc):"");
  el.appendChild(sub);
  /* v71：官方描述 + 效果说明**合成一段**，不再单独占一行「游戏内效果：」 */
  var eff=moveEffectText(mid);
  var body=(mv.desc||"") + (eff ? ((mv.desc?"\n\n":"")+eff) : "");
  if(body){ var d=document.createElement("div"); d.className="mi-desc"; d.textContent=body; el.appendChild(d); }
  if(!fromHover){
    var c=document.createElement("div"); c.className="mi-close"; c.textContent="点任意处关闭"; el.appendChild(c);
  }
  _miHover=!!fromHover;
  if(_miTimer){ clearTimeout(_miTimer); _miTimer=null; }
  if(_miClose){ document.removeEventListener("pointerdown", _miClose, true); _miClose=null; }
  var placed=false;
  if(anchorEl && anchorEl.getBoundingClientRect){
    var r=anchorEl.getBoundingClientRect();
    if(r && (r.width>0 || r.height>0)){
      el.style.transform="none"; el.style.bottom="auto"; el.style.left="0px"; el.style.top="0px";
      el.classList.remove("hidden");
      var tipW=el.offsetWidth||300, tipH=el.offsetHeight||120;
      var vw=(window&&window.innerWidth)||1280, vh=(window&&window.innerHeight)||800;
      var left=clamp(Math.round(r.left+r.width/2-tipW/2), 10, Math.max(10, vw-tipW-10));
      var top=Math.round(r.top-tipH-10);
      if(top<10) top=Math.min(Math.max(10, vh-tipH-10), Math.round(r.bottom+10));
      el.style.left=left+"px"; el.style.top=top+"px";
      placed=true;
    }
  }
  if(!placed){
    el.style.left="50%"; el.style.top="auto"; el.style.bottom="13%"; el.style.transform="translateX(-50%)";
    el.classList.remove("hidden");
  }
  if(!fromHover){
    _miTimer=setTimeout(hideMoveInfo, 8000);          /* 8 秒后自动收起 */
    _miClose=function(){ hideMoveInfo(); };
    setTimeout(function(){ if(_miClose) document.addEventListener("pointerdown", _miClose, true); }, 80);
  }
}
/* 鼠标悬浮即时看技能介绍；触屏长按 450ms 或右键也可看，拖动自动取消 */
function bindMoveInfo(el, mid){
  var timer=null, sx=0, sy=0;
  function cancel(){ if(timer){ clearTimeout(timer); timer=null; } }
  el.addEventListener("pointerenter", function(e){
    if(!e.pointerType || e.pointerType==="mouse") showMoveInfo(mid, el, true);
  });
  el.addEventListener("pointerdown", function(e){
    if(_miHover) hideMoveInfo();
    if(e.pointerType==="mouse" && e.button!==0) return;
    el._lpFired=false;
    sx=e.clientX; sy=e.clientY; cancel();
    timer=setTimeout(function(){ timer=null; el._lpFired=true; showMoveInfo(mid, el, false); }, 450);
  });
  el.addEventListener("pointermove", function(e){
    if(timer && (Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy))>8) cancel();
  });
  el.addEventListener("pointerup", cancel);
  el.addEventListener("pointercancel", cancel);
  el.addEventListener("pointerleave", function(e){
    cancel();
    if((!e.pointerType || e.pointerType==="mouse") && _miHover) hideMoveInfo();
  });
  el.addEventListener("click", function(e){
    if(el._lpFired){ el._lpFired=false; e.preventDefault(); e.stopImmediatePropagation(); }
    else hideMoveInfo();
  }, true);
  el.addEventListener("contextmenu", function(e){ e.preventDefault(); showMoveInfo(mid, el, false); });
}
