/*
 * Hi8 TV · the posts. Each post is one video and a few lines on why it's worth watching.
 *
 *   every: 'week' or 'month'. How often a new one is the pick: "VIDEO OF THE WEEK" (or OF THE MONTH). The newest post
 *          of each week (or month) is that week's pick; older ones go to the archive, by month.
 *
 * To post: copy the example below into `posts`, paste the YouTube or Vimeo link, fill in the rest, commit. The site
 * redeploys by itself. A post with a date in the future stays hidden until that day, so you can line up a month at once
 * (the page then says when the next one drops). Each post gets its own link: hi8ctane.com/tv/?v=<slug>.
 *
 *   { date: '2026-12-14',                                   // the day it goes up (YYYY-MM-DD)
 *     url: 'https://www.youtube.com/watch?v=XXXXXXXXXXX',   // YouTube (watch, youtu.be, shorts) or Vimeo
 *     title: 'Levante Season', sport: 'kite',               // kite, wing, surf, mtb, mx, wake, skate, snow, other
 *     rider: 'Rider name', by: 'Filmer name', place: 'Tarifa', mins: '4:12',   // or channel: 'Who made it' for a video essay
 *     slug: 'levante-season',                                // optional: the link's last part (made from the title if left out)
 *     story: 'Why we picked it, in two or three lines.\n\nA blank line starts a new paragraph.' },
 *
 * Only videos you made or have permission to show. The credit always shows: who rode, who filmed.
 */
window.HI8_TV = {
  every: 'week',
  posts: [
    { date: '2026-12-07', url: 'https://www.youtube.com/watch?v=bA72DkhCYeU', title: 'Road, roof, backcountry: the gaps', slug: 'snowboarding-gaps', sport: 'snow',
      channel: 'Slopechat',
      story: 'Slopechat goes through the history of extreme snowboarding gaps and sorts them into three kinds: the road gaps, the roof gaps and the backcountry features.\n\nIt follows how the tricks progressed at the legendary spots around the world, what makes each gap so hard to clear, and the legacy those spots left on the sport.' },
    // lined up, one a week: each stays hidden until its Monday
    { date: '2026-12-14', url: 'https://www.youtube.com/watch?v=Qehgf8ZMiDY', title: 'Cannonball', slug: 'cannonball', sport: 'skate',
      channel: 'Red Bull',
      story: 'Red Bull\'s skate team in one full-length video, and it never lets up. It opens with Chloe and Yuto and builds all the way to Foy\'s ender.\n\nNo brakes, high stakes. Put it on before a session and try to sit still.\n\nMusic: "Summon the Fire" The Comet Is Coming · "Oblivious" Jessica Lee Mayfield · "You Will Leave Me Behind" Circa 40 · "Sober Song" Nick Andre · "Unknown Road" Stolen Nova · "Try Me" Witch · "For a Little While" Langhorne Slim · "Organically Slidin" Larry June · "Routine 7" Slate · "Plain Tiger" Cocteau Twins · "You\'ve Got to Be Kidding" Drug Dealer · "Woman" Timbre Timbre' },
    { date: '2026-12-21', url: 'https://www.youtube.com/watch?v=US8bZN87vDg', title: 'Herlings in the Oregon sand', slug: 'herlings-oregon-sand', sport: 'mx',
      rider: 'Jeffrey Herlings', by: 'Dirt Shark', place: 'Oregon, USA',
      story: 'Fresh off his sixth MXGP world title, Jeffrey "The Bullet" Herlings swaps the GP paddock for the dunes of the Pacific Northwest on his Honda HRC CRF450R.\n\nNo gate drops, no lap times to chase. Just the king of sand, wide open on the dunes and sand tracks of Oregon.' },
    { date: '2026-12-28', url: 'https://www.youtube.com/watch?v=hMqESrYPSUY', title: 'WTF ft. Brandon Semenuk', slug: 'wtf-brandon-semenuk', sport: 'mtb',
      rider: 'Brandon Semenuk', by: 'ö Clever',
      story: 'ö Clever kicks off a new series with Brandon Semenuk: a few days of riding, friends, and whatever happens along the way. No set plan.\n\nStick with it. The title starts to make sense about halfway through.' },
    { date: '2027-01-04', url: 'https://www.youtube.com/watch?v=B-lIBtzmF3o', title: 'Craig Anderson: Moments', slug: 'craig-anderson-moments', sport: 'surf',
      rider: 'Craig Anderson', by: 'Quiksilver',
      story: 'A collection of moments from Quiksilver\'s Craig Anderson, surfing his way around the globe in that trademark style.\n\nHe works closely with Haydenshapes Surfboards and keeps pushing what his surfing can do. Watch the lines.' }
  ]
};
