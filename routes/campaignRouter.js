const { Router } = require("express");

const router = Router();

const CAMPAIGN_API_URL = "https://ads.creatortraffic.com/api/v1";

/**
 * GET or POST /api/campaigns/pause
 *
 * Pauses a campaign.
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
      .json({ error: "Campaign integration not configured" });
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
    const upstreamRes = await fetch(
      `${CAMPAIGN_API_URL}/campaigns/${encodeURIComponent(campaignName)}/pause`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": apiKey,
        },
        signal: AbortSignal.timeout(10000),
      },
    );

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      console.error(
        `[campaigns] pause "${campaignName}" failed: ${upstreamRes.status} ${text}`,
      );
      return res
        .status(upstreamRes.status)
        .json({ error: "Failed to pause campaign" });
    }

    console.log(`[campaigns] paused "${campaignName}"`);
    return res.json({ success: true, campaign_name: campaignName });
  } catch (err) {
    console.error(`[campaigns] pause "${campaignName}" error:`, err.message);
    return res.status(502).json({ error: "Failed to pause campaign" });
  }
};

router.route("/pause").get(pauseCampaign).post(pauseCampaign);

module.exports = router;
