// Markdown du fil d'observation : du texte échappé, jamais du HTML issu d'un agent.
'use strict';
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function inline(s) {
    return esc(s).replace(/`([^`\n]+)`/g,'<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
      .replace(/(^|\s)\*([^*\n]+)\*(?=\s|[.,!?;:]|$)/g,'$1<em>$2</em>')
      .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|\/(?!\/)[^\s)]*|#[^\s)]*)\)/g,'<a href="$2" rel="noopener noreferrer">$1</a>');
  }
  function html(source) {
    const lines=String(source||'').replace(/\r\n/g,'\n').split('\n');
    let out='', list=null;
    const close=()=>{if(list){out+='</'+list+'>';list=null;}};
    for(let i=0;i<lines.length;i++){
      const line=lines[i];
      if(/^\s*```/.test(line)){
        close();const code=[];while(++i<lines.length&&!/^\s*```/.test(lines[i]))code.push(lines[i]);
        out+='<pre><code>'+esc(code.join('\n'))+'</code></pre>';continue;
      }
      const heading=line.match(/^(#{1,6})\s+(.+)/);
      if(heading){close();out+='<h'+Math.min(heading[1].length+1,6)+'>'+inline(heading[2])+'</h'+Math.min(heading[1].length+1,6)+'>';continue;}
      if(i+1<lines.length&&line.includes('|')&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])){
        close();const cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(x=>inline(x.trim()));
        out+='<div class="boucle-table"><table><thead><tr>'+cells(line).map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>';i++;
        while(i+1<lines.length&&lines[i+1].includes('|'))out+='<tr>'+cells(lines[++i]).map(x=>'<td>'+x+'</td>').join('')+'</tr>';
        out+='</tbody></table></div>';continue;
      }
      const item=line.match(/^\s*(?:([-*+])|(\d+)[.)])\s+(.+)/);
      if(item){const type=item[2]?'ol':'ul';if(list!==type){close();out+='<'+type+'>';list=type;}out+='<li>'+inline(item[3])+'</li>';continue;}
      close();
      if(/^>\s?/.test(line))out+='<blockquote>'+inline(line.replace(/^>\s?/,''))+'</blockquote>';
      else if(line.trim())out+='<p>'+inline(line)+'</p>';
    }
    close();return '<div class="boucle-markdown">'+(out||'<p>—</p>')+'</div>';
  }
  window.FormatBoucle={html,esc};
})();
