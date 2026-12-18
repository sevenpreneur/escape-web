export interface GoogleUserProfile {
  email: string;
  name: string;
  picture: string | null;
}

function getGoogleClientId(): string {
  return (
    process.env.GOOGLE_OAUTH_ID ||
    process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ID ||
    ""
  ).trim();
}

function getGoogleClientSecret(): string {
  return (process.env.GOOGLE_OAUTH_SECRET || "").trim();
}

async function fetchGoogleUserProfile(
  accessToken: string
): Promise<GoogleUserProfile | null> {
  const response = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    email?: unknown;
    email_verified?: unknown;
    name?: unknown;
    picture?: unknown;
  };

  if (typeof data.email !== "string" || data.email.trim().length === 0) {
    return null;
  }

  if (data.email_verified === false || data.email_verified === "false") {
    return null;
  }

  const email = data.email.trim().toLowerCase();
  const name =
    typeof data.name === "string" && data.name.trim().length > 0
      ? data.name.trim()
      : email.split("@")[0] || email;
  const picture =
    typeof data.picture === "string" && data.picture.trim().length > 0
      ? data.picture.trim()
      : null;

  return { email, name, picture };
}

/**
 * Verifies a Google OAuth access token (and its audience against GOOGLE_OAUTH_ID)
 * and returns the normalized Google user profile.
 */
export async function verifyGoogleAccessToken(
  accessToken: string
): Promise<GoogleUserProfile | null> {
  if (!accessToken || accessToken.trim().length === 0) {
    return null;
  }

  try {
    const clientId = getGoogleClientId();
    if (clientId) {
      const tokenInfoRes = await fetch(
        `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
        { cache: "no-store" }
      );
      if (!tokenInfoRes.ok) {
        return null;
      }
      const tokenInfo = (await tokenInfoRes.json()) as {
        aud?: unknown;
        azp?: unknown;
      };
      const matchesClient =
        tokenInfo.aud === clientId || tokenInfo.azp === clientId;
      if (!matchesClient) {
        return null;
      }
    }

    return await fetchGoogleUserProfile(accessToken);
  } catch {
    return null;
  }
}

/**
 * Exchanges a Google OAuth authorization code (from @react-oauth/google
 * `flow: "auth-code"` popup using `redirect_uri: "postmessage"`) for an
 * access token using GOOGLE_OAUTH_ID + GOOGLE_OAUTH_SECRET, then fetches the
 * verified Google user profile.
 */
export async function verifyGoogleAuthCode(
  code: string
): Promise<GoogleUserProfile | null> {
  const clientId = getGoogleClientId();
  const clientSecret = getGoogleClientSecret();
  if (!code || !clientId || !clientSecret) {
    return null;
  }

  try {
    const params = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: "postmessage",
      grant_type: "authorization_code",
    });

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
      cache: "no-store",
    });

    if (!tokenRes.ok) {
      return null;
    }

    const tokenData = (await tokenRes.json()) as {
      access_token?: unknown;
    };

    if (
      typeof tokenData.access_token !== "string" ||
      tokenData.access_token.trim().length === 0
    ) {
      return null;
    }

    return await fetchGoogleUserProfile(tokenData.access_token);
  } catch {
    return null;
  }
}
