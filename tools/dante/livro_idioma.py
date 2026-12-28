"""Nove de Dante · as duas edições (pt-BR na raiz, en em /en/) e a troca entre elas.

Regra: português para quem escolheu pt-BR no seletor do site; inglês para qualquer outro idioma.
O redirecionamento só acontece com escolha GRAVADA no seletor (localStorage "lido.lang"): sem escolha,
os dois endereços abrem direto (o robô do Google e os links completos não são redirecionados).
Pela vitrine, o site já leva cada leitor à edição do seu idioma (livros-idioma.js).
As âncoras (#noite-3 etc.) são as mesmas nas duas edições e vão junto na troca.
"""

def _para(ed):   # endereço da outra edição, relativo à página atual
    return {'pt': {'pt': './', 'en': 'en/'}, 'en': {'pt': '../', 'en': './'}}[ed]

def HEAD(ed):
    """no <head>, antes de tudo: vai para a edição da escolha gravada"""
    alvo = _para(ed)['en' if ed == 'pt' else 'pt']
    cond = 'l&&l!=="pt"' if ed == 'pt' else 'l==="pt"'
    return (f'<script>(function(){{try{{var l=localStorage.getItem("lido.lang");if({cond})'
            f'location.replace("{alvo}"+location.search+location.hash)}}catch(e){{}}}})();</script>')

def BOTAO(ed):
    p = _para(ed)
    a = lambda e, rot, lg: (f'<a href="{p[e]}" data-ed="{e}" lang="{lg}" hreflang="{lg}"'
                            + (' aria-current="true"' if e == ed else '') + f'>{rot}</a>')
    rot = 'Idioma / Language' if ed == 'pt' else 'Language / Idioma'
    return f'<span class="chip lg" role="group" aria-label="{rot}">{a("pt", "PT", "pt-BR")}<span aria-hidden="true">·</span>{a("en", "EN", "en")}</span>'

def SCRIPT(ed):
    """troca de edição pelo botão PT · EN (grava a escolha) e quando o idioma muda em outra aba do site"""
    return ('<script>(function(){var ED="' + ed + '";'
            'function vai(href){location.href=href+location.hash}'
            'document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-ed]");if(!a)return;e.preventDefault();'
            'var q=a.getAttribute("data-ed");if(q===ED)return;'
            'try{var l=localStorage.getItem("lido.lang");if(q==="pt"||!l||l==="pt")localStorage.setItem("lido.lang",q)}catch(x){}'
            'vai(a.getAttribute("href"))});'
            'addEventListener("storage",function(e){if(e.key!=="lido.lang"||!e.newValue)return;var q=e.newValue==="pt"?"pt":"en";'
            'if(q!==ED){var a=document.querySelector(\'[data-ed="\'+q+\'"]\');if(a)vai(a.getAttribute("href"))}});'
            '})();</script>')
