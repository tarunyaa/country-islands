// Translated from the verified AS2 GameZIP. These are preservation stubs.
const inventory = {Store:'Store Items',divider:'- - - - - - - - - - - -',Early:'Early Poptropica',Shark:'Shark Tooth',Time:'Time Tangled',Carrot:'24 Carrot',Super:'Super Power',Spy:'Spy',Nabooti:'Nabooti',BigNate:'Big Nate',Astro:'Astro-Knights',Counter:'Counterfeit',Reality:'Reality TV',Myth:'Mythology',Trade:'Skullduggery',Steam:'Steamworks',Peanuts:'Great Pumpkin',Cryptid:'Cryptids',West:'Wild West',Wimpy:'Wimpy Wonderland',Japan:'Red Dragon',Shrink:'Shrink Ray',Train:'Mystery Train',GameShow:'Game Show',Ghost:'Ghost Story',Shipwreck:'S.O.S.',Vampire:"Vampire's Curse",Woodland:'Twisted Thicket',Tribal:'Poptropolis Games',Charlie:'Chocolate Factory',Boardwalk:'Wimpy Boardwalk',Moon:'Lunar Colony',Villain:'Super Villain',Zombie:'Zomberry',NightWatch:'Night Watch',Backlot:'Back Lot'};
const cards = ['3081','3100','3109','3223','3244','3020','3057','3022','3050','3070','3071'].map(id=>({id,price:'0'}));
const stubs = {
  '/comics/get_comic_streams.php':'answer=ok&comic_streams_json=%7B%7D',
  '/creatorClips/get_creator_clips.php':'answer=ok&creator_clips_json=%7B%7D',
  '/games/interface/get_games.php':'answer=ok&games_json=%5B%5D',
  '/getPrefix.php':'prefix=http%3A%2F%2Fwww.poptropica.com',
  '/get_credits.php':'credits=0&credit_change=0',
  '/get_item_desc.php':'desc=Item',
  '/error_message.php':'errorMessage=Sorry, that room is not\\navailable right now&messageTime=7000',
  '/login.php':'answer=nologin','/set_skullduggery.php':'answer=nologin',
  '/get_campaign_list.php':'answer=ok&on_main_json=%7B%7D&off_main_json=%7B%7D&cache=3600',
  '/redeem_credits.php':'status=true&credits=0',
  '/ratings/get_items_ratings.php':'answer=ok&items_ratings_json=%7B%22undefined%22%3A4%7D',
  '/time_limited_is_active.php':'answer=ok&json=%5B%5D',
  '/photos/get_scene_photos.php':'answer=ok&json=%7B%7D',
  '/brain/track.php':'','/photos/get_user_photos.php':''
};
const encode = s => encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
/** PHP urlencode, including spaces and tilde. */
const phpEncode = s => encode(s).replace(/%20/g,'+').replace(/~/g,'%7E');
const reply = (body,status=200) => new Response(body,{status,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store'}});
export async function handleLegacyService(request) {
  const path = new URL(request.url).pathname;
  if (Object.hasOwn(stubs,path)) return reply(stubs[path]);
  if (path==='/time.php') return reply(String(Math.floor(Date.now()/1000)));
  if (path==='/get_inventory_menu.php') return reply('answer=ok&json='+phpEncode(JSON.stringify(inventory)));
  if (path==='/list_redeemable_items.php') {
    let value='';
    if (request.method==='POST') {
      const type=request.headers.get('content-type')||'';
      if(type.startsWith('application/x-www-form-urlencoded')||type.startsWith('multipart/form-data')) {
        const data=await request.formData();
        value=data.get('cats')||'';
      }
    }
    const result=Object.create(null);
    for(const cat of String(value).split('|'))result[phpEncode(cat)]=cat==='2001'?cards:[];
    return reply('items_info='+JSON.stringify(result));
  }
  // Explicitly unsupported; never expose raw PHP or pretend it saved an image.
  if(path==='/save_image.php')return reply('Image export is not implemented.',501);
  return null;
}
