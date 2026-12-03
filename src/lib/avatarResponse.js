export async function isMissingAvatar(response) {
  if (response.status === 404) return true
  if (response.status !== 400) return false
  return (await response.clone().json().catch(() => null))?.code === 'NoSuchKey'
}
