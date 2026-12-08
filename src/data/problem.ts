export function problemFor(
  e: unknown,
  notFound = "That request is not there any more.",
  conflict = "You already have a pending request for that tenant.",
) {
  const code = e instanceof Error ? (e as { code?: string }).code : undefined;
  if (code === "has_active_pass")
    return "You already have an approved gatepass, so you cannot request another one.";
  if (code === "no_tenant")
    return "We could not find a tenant with that name and unit. Check the details and try again.";
  if (code === "needs_review")
    return "This is the visitor's first entry. Check their ID and let them in from the review screen.";
  if (code === "stale_server")
    return "The server is out of date and did not record this entry. Nothing was recorded.";
  if (code === "visit_date_passed")
    return "That visit date has already passed.";

  if (e instanceof Error && e.message === "timeout")
    return "The server took too long. Try again.";
  if (e instanceof TypeError)
    return "No connection. Check your Wi-Fi and try again.";
  if (e instanceof Error && e.message === "400")
    return "Check the details and try again.";
  if (e instanceof Error && e.message === "401") return "Sign in again.";
  if (e instanceof Error && e.message === "403")
    return "You are not allowed to do that.";
  if (e instanceof Error && e.message === "404") return notFound;
  if (e instanceof Error && e.message === "409") return conflict;
  return "Something went wrong.";
}

export type Status = "loading" | "empty" | "error" | "content";
