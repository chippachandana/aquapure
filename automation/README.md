# Daily Instagram workflow

`instagram-workflow.json` runs every day at 10:00 Asia/Kolkata:

Schedule > pick product > Gemini caption and hashtags > Cloudflare AI image > Cloudinary > Instagram container > wait until ready > publish > save media ID and link

- **Real product:** the API chooses an in-stock Firestore product that was posted least recently.
- **No duplicates:** one record per day (`instagramPosts/2026-12-25`) must be claimed first. The publish step is never retried automatically.
- **Failures** are saved with the reason, shown on the admin Instagram page, and marked failed in n8n's execution history.
- **Safe by default:** `publishEnabled` is `false`. A run then makes the caption and image but does not post.
- The old workflow had a pinned image that repeated on every test run. It has been removed.

## 1. Import

1. Deploy the admin panel first, with `AUTOMATION_KEY` set.
2. n8n > Create workflow > menu (three dots) > Import from file > `automation/instagram-workflow.json`.
3. Open **Config** and set `apiBaseUrl` and `instagramUserId`.

## 2. Credentials

| Node | Credential type | Value |
|---|---|---|
| Message a model | Google Gemini | Your existing one should link itself; otherwise select it |
| Cloudflare Image Generation | Header Auth | Your existing one: `Authorization` = `Bearer <Cloudflare token>` |
| Claim Product, Log Test Run, Log Publishing, Log Published, Log Failure | Header Auth, new "AquaPure API" | `x-automation-key` = your `AUTOMATION_KEY` |
| Create Instagram Container, Check Container, Publish Post, Get Permalink | Header Auth, new "Instagram" | `Authorization` = `Bearer <Instagram token>` |
| Upload to Cloudinary | None | Uses the unsigned preset named in Config |

## 3. Instagram token, without a business portfolio

The workflow uses the **Instagram API with Instagram Login**. Meta's documentation says this route needs neither a Facebook Page nor a business portfolio, so the earlier portfolio block should not matter.

1. In the Meta app dashboard, add the **Instagram** product and open **API setup with Instagram login**. If your app is not a Business type app, Meta asks you to create one that is.
2. Add your professional Instagram account. If asked, give it a tester role and accept the invitation in Instagram.
3. The app needs `instagram_business_basic` and `instagram_business_content_publish`. Click **Generate token**. It lasts 60 days.
4. Get the user ID. This prompts for the token, so it is not saved in your command history:

```powershell
$t = Read-Host "Instagram token"; Invoke-RestMethod "https://graph.instagram.com/v27.0/me?fields=user_id,username" -Headers @{Authorization="Bearer $t"} | ConvertTo-Json -Depth 5
```

Standard Access is enough for your own account, so app review is not needed.

## 4. Test, then publish

1. Click **Execute workflow** with `publishEnabled` false. The admin Instagram page should show a test run with a new image and caption.
2. Set `publishEnabled` to `true` and execute again. **This posts publicly to your account.**
3. Activate or publish the workflow with the toggle at the top right. Keep n8n running.

## 5. Get a real scheduled run for the recording

Do this before recording. Set the Schedule Trigger to a few minutes ahead, activate the workflow and wait. Open **Executions** and check that the run was started by the trigger. Then set the time back to 10:00.

Only one post is allowed per day. If you already published manually today, a scheduled run stops at "Already Posted Today", so let the schedule make the first real post.

## Optional: WhatsApp Status bonus

The last node is disabled and untested. Run WAHA locally in Docker with a secondary number, add its API key as a Header Auth credential, check `wahaUrl` in Config, and enable the node.

To change the workflow, edit `build-workflow.mjs`, then run `node automation/build-workflow.mjs` and `node --test automation/workflow.test.mjs`.
