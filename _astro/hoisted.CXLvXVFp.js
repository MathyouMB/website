const s=document.querySelector(".Navbar"),o=()=>s?.classList.toggle("is-scrolled",window.scrollY>8);o();window.addEventListener("scroll",o,{passive:!0});
