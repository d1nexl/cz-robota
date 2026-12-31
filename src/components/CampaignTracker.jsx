import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { getVisitorId } from "../utils/visitorId";

function getCampaignStorageKey(campaignCode) {
  return `campaign_tracked_${campaignCode}`;
}

export default function CampaignTracker() {
  const location = useLocation();

  useEffect(() => {
    const trackCampaignClick = async () => {
      try {
        const url = new URL(window.location.href);
        const campaignCode = url.searchParams.get("campaign");

        if (!campaignCode) return;

        const alreadyTracked = sessionStorage.getItem(
          getCampaignStorageKey(campaignCode),
        );

        if (alreadyTracked) return;

        const visitorId = getVisitorId();

        const {
          data: { session },
        } = await supabase.auth.getSession();

        const payload = {
          campaign_code: campaignCode,
          visitor_id: visitorId,
          user_id: session?.user.id || null,
          page: window.location.pathname,
          referrer: document.referrer || null,
          user_agent: navigator.userAgent || null,
        };

        const { error } = await supabase
          .from("campaign_clicks")
          .insert(payload);

        if (error) {
          console.error("Campaign tracking insert error:", error);
          return;
        }

        sessionStorage.setItem(getCampaignStorageKey(campaignCode), "1");
        localStorage.setItem("last_campaign_code", campaignCode);

      } catch (error) {
        console.error("Campaign tracking error:", error);
      }
    };

    trackCampaignClick();
  }, [location.pathname, location.search]);

  return null;
}
