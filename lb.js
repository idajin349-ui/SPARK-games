/* 불티 게임 점수 모으기 (세 게임이 함께 써요)
   ▼ 구글 Apps Script "웹 앱" 주소를 따옴표 안에 붙여 넣으세요. 비워 두면 점수는 각자 폰에만 저장돼요. */
const LB_URL = 'https://script.google.com/macros/s/AKfycbyYAmNo7Wk9BKKZdLp0umhxgdYgOibRDBBRgkBlOyEOeHQ1cVhkBOMP5OE8cJ5eFWbh/exec';

(function(){
  let dev='anon';
  try{ dev=localStorage.getItem('spark-dev'); if(!dev){ dev=Math.random().toString(36).slice(2,10)+Date.now().toString(36); localStorage.setItem('spark-dev',dev); } }catch(_){}
  window.LB={
    on: !!LB_URL, dev,
    // 기록 보내기: {game, poster, name, score, extra} 또는 이름 바꾸기 {type:'name', name}
    send(o){ if(!LB_URL) return; try{ fetch(LB_URL,{method:'POST',mode:'no-cors',keepalive:true,headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({},o,{dev}))}); }catch(_){} },
    // 랭킹 받아 오기: [{p:장소, n:이름, s:점수, x:추가정보, dev}]
    load(game,q){ if(!LB_URL) return Promise.resolve(null);
      return fetch(LB_URL+'?game='+encodeURIComponent(game)+'&'+(q||''),{cache:'no-store'}).then(r=>r.json()).then(j=>j&&j.rows||null).catch(()=>null); }
  };
})();
