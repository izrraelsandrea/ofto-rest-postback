const { Router } = require("express");

const router = Router();

const CT_BASE_URL = "https://ads.creatortraffic.com/api/v1";

/**
 * GET or POST /api/campaigns/pause
 *
 * Pauses a CreatorTraffic campaign.
 *
 * GET:  ?campaign_name=...
 * POST: { "campaign_name": "..." }  ({ "campaign": { "name": "..." } } also works)
 */
const pauseCampaign = async (req, res) => {
  const apiKey = process.env.CREATORTRAFFIC_API_KEY;
  if (!apiKey) {
    console.error("[campaigns] CREATORTRAFFIC_API_KEY not configured");
    return res
      .status(500)
      .json({ error: "CreatorTraffic integration not configured" });
  }

  const campaignName =
    req.query.campaign_name ??
    req.body?.campaign_name ??
    req.body?.campaign?.name;

  // "." and ".." would change the upstream path even after encoding
  if (
    typeof campaignName !== "string" ||
    !campaignName.trim() ||
    [".", ".."].includes(campaignName)
  ) {
    return res
      .status(400)
      .json({ error: "Missing or invalid field: campaign_name" });
  }

  try {
    const ctRes = await fetch(
      `${CT_BASE_URL}/campaigns/${encodeURIComponent(campaignName)}/pause`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": apiKey,
        },
        signal: AbortSignal.timeout(10000),
      },
    );

    const text = await ctRes.text();
    let details = text;
    try {
      details = JSON.parse(text);
    } catch {
      // not JSON — return the raw text
    }

    if (!ctRes.ok) {
      console.error(
        `[campaigns] pause "${campaignName}" failed: ${ctRes.status} ${text}`,
      );
      return res
        .status(ctRes.status)
        .json({ error: "CreatorTraffic API error", details });
    }

    console.log(`[campaigns] paused "${campaignName}"`);
    return res.json({ success: true, campaign_name: campaignName, details });
  } catch (err) {
    console.error(`[campaigns] pause "${campaignName}" error:`, err.message);
    return res.status(502).json({ error: "Failed to reach CreatorTraffic" });
  }
};

router.route("/pause").get(pauseCampaign).post(pauseCampaign);

module.exports = router;
