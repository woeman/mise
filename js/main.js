/* Mise — the page's hash router. The game (js/game.js) takes #sam (home: cameras or floor plan), #sam-cams, #sam-floor, #sam-menu,
   #sam-staff, #sam-decor, #sam-more and #sam-fine / #sam-pizza (pick a venue). The older screens keep #play (Sim Hub), #sam-blake (Blake's office),
   #sam-books-*, #sam-learn, #sam-learn-N, #sam-daily, #sam-room, and #sam-karen (Karen Battle, js/karen.js). #sam-tour starts Blake's quick tour (js/tutorial.js) on the title page. Margin sends its old #play and #sam links here. */
{
function route(){SAMUI.stop();MUI.stop();let h=location.hash.slice(1);
 if(h=="sam-tour"&&window.TOUR){history.replaceState(null,"","#sam-title");h="sam-title";setTimeout(()=>TOUR.start(),0)} // Blake's quick tour (js/tutorial.js)
if(!/^(play|sam)(-[a-z0-9-]+)?$/.test(h))h="sam";
 if(!MUI.route(h))SAMUI.route(h);window.scrollTo(0,0)}
if(window.WATCH)for(const f of["watch-nights","watch"]){const w=document.createElement("script");w.src=`js/${f}.js`;w.async=false;document.body.append(w)} // ?watch=1: the game plays itself (js/watch.js), and none of the screens open
else{addEventListener("hashchange",route);route()}
}
