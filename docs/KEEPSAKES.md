# Guest book, voice messages, clips and time capsule

How the things guests leave are stored. The code is in `lib/keepsakes/`, `lib/dashboard/keepsakes.ts` and `components/keepsakes/`.

- **One record each.** Type `keepsake`, ID from `privateId('keepsake')`, so strangers can't read it. `kind` is note, capsule, voice or video; `state` is uploading, waiting, shown or hidden. Nothing shows to guests until it's `shown`.
- **Not in the Studio on purpose**, because opening a record there would spoil the capsule.
- **Files are locked.** Anyone can list the files in a public Sanity dataset, so clips and voice messages are cut into 3.5 MB pieces (Vercel refuses requests over 4.5 MB) and encrypted with a key that only the private record has. `/media/[id]` plays approved ones and `/dashboard/media/[id]` plays any of them for the couple. Deleting the record deletes the only key.
- **Time capsule.** Before the first anniversary the dashboard only gets a count. The "Keep everything" zip does include the notes, in a file whose name says when to open it, because a backup without them could lose them.
- **Limits** are in `lib/keepsakes/rules.ts`: clips 60 seconds, voice 2 minutes, and new files stop at 60 GB in total to leave room for photos in Sanity's free 100 GB.
- **Unfinished uploads** older than a day are removed when the couple opens Messages.
- **Album photos** (`albumPhoto`) are ordinary public photos, like the gallery.
