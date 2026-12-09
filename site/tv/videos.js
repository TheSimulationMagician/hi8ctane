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
    // lined up, one a week: each stays hidden until its Monday. Titles, credits and lines still to come.
    { date: '2026-12-14', url: 'https://www.youtube.com/watch?v=Qehgf8ZMiDY', title: 'Episode 02', slug: 'episode-02', sport: 'other' },
    { date: '2026-12-21', url: 'https://www.youtube.com/watch?v=US8bZN87vDg', title: 'Episode 03', slug: 'episode-03', sport: 'other' },
    { date: '2026-12-28', url: 'https://www.youtube.com/watch?v=hMqESrYPSUY', title: 'Episode 04', slug: 'episode-04', sport: 'other' },
    { date: '2027-01-04', url: 'https://www.youtube.com/watch?v=B-lIBtzmF3o', title: 'Episode 05', slug: 'episode-05', sport: 'other' }
  ]
};
