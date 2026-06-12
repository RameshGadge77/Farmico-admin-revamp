export const SESSION_COOKIE_NAME = "farmico_admin_session";

export function hasSessionCookie(cookieHeader?: string | null) {
  return Boolean(
    cookieHeader
      ?.split(";")
      .some((part) => part.trim().startsWith(`${SESSION_COOKIE_NAME}=`)),
  );
}
