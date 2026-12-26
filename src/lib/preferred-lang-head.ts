export const PREFERRED_LANG_KEY = "supernsh-preferred-lang";

export const preferredLangHeadScript = `(()=>{let l;try{l=localStorage.getItem(${JSON.stringify(PREFERRED_LANG_KEY)})}catch{}document.documentElement.dataset.preferredLang=l==="rust"?"rust":"tsx"})()`;
