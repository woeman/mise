/* Mise — the page's hash router. Routes: #play (Sim Hub), #sam (Blake's home, the default), #sam-fine, #sam-pizza,
   #sam-books-*, #sam-learn, #sam-learn-N, #sam-daily, #sam-room. Margin's own page sends its old #play and #sam links here. */
{
function route(){SAMUI.stop();let h=location.hash.slice(1);if(!/^(play|sam)(-[a-z0-9-]+)?$/.test(h))h="sam";
 SAMUI.route(h);window.scrollTo(0,0)}
addEventListener("hashchange",route);route();
}
