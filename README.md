# /hlgg/'s Custom Code

*hacker voice* This is Immergrok, I've successfully infiltrated. With the help of Immerred I will take this place down from the inside.

## EMOTES

  Please keep emote names the same as they are on cytube <br> 
  If you rename an emote on the cytube, please rename the file here on the github as well <br> 
  for the filenames, emotes with "?" and "/" in the name have those characters changed, ? becomes - and / becomes _ <br> 
  Emote tags are defined in "emote-tags.json" you can edit them from here or from inside cytube <br>
  
  TO UPLOAD EMOTES: <br> 
    1. Click on the "emotes" folder <br> 
    2. Click "Add file" and on the dropdown click "Upload files" <br> 
    3. Add your emotes <br> 
    4. click "Commit changes" <br> 

## Soundposts

  Information pertaining to soundposts can be found in the soundpost folder

## MOTD

This is basically just the "cytube plus" motd ripped out.

Plain text or normal HTML still works. If you want tabs, put each tab in a
top-level element with `data-motd-tab`. <br>
The below CSS will give you this
<img src="https://raw.githubusercontent.com/om3tcw/r/refs/heads/emotes/other/MOTD%20Example.png">

```html
<div data-motd-tab="Streams">
  <div style="display:flex;justify-content:center;gap:6px;font-size:12px;flex-wrap:wrap">
    <a href="https://www.youtube.com/watch?v=QmxzjAsWqAI">MangoJohn Announce - 12/09</a> |
    <a href="https://www.youtube.com/watch?v=AY1v8-jOZxk">Mori 6th Anniversary Live - 12/09</a> |
    <a href="https://holodex.net/watch/Hre-BogsNJg">Ina 6th Anni Outfit - 14/09</a>
  </div>
</div>

<div data-motd-tab="Concerts">
<div style="display:flex;justify-content:center;gap:6px;font-size:12px;flex-wrap:wrap">  
<a href="https://spwn.jp/events/evt_26100602-engirys1stlive">IRyS 1st Concert HOPE - 06/10</a>|
<a href="https://spwn.jp/events/evt_26102902-engmiko2ndlive">Sakura Miko 2nd Live "Blooming Parade!!" - 29/10</a>|
<a href="https://spwn.jp/events/evt_26112902-engreglossarlive">ReGLOSS AR LIVE「X-ReCHORD」 - 29/11</a>|
</div>
</div>
```

## Updating js/css 

  After making changes on github the changes are sync'd to cloudflare. The bote then pulls the files from CF and serves them, the sync can take 1-2 minutes so wait before asking for a channel refresh. <br> 
  After updating CSS ask a purple to refresh the CSS from within the bote <br> 
  After updating JS go into "main.js" and update this function, incrementing the number by 1 will avoid any issues with stale cache files. Increase this by one: "?ver=X-XX-XX;" full function below <br>
  
  "function makeLiveCDNLink(fileName) { <br> 
  return CURRENT_CDN + "/" + fileName + "?ver=X-XX-XX"; <br> 
  }" <br> 

## Commands
  Commands below are mod+ <br>  
  /setgold TARGET, /unsetgold TARGET <br> 
  /mikubeam TARGET <br> 
  /ninomode TARGET, TARGET2, TARGET3, /ninomode off - Currently disabled. <br> 
  /uoh on, /uoh off <br> 
