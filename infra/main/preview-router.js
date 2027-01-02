// CloudFront Function (viewer request) for pull request previews.
// The bucket holds one folder per pull request, and the hostname picks the folder:
//   pr-3.preview.<domain>/           -> /pr-3/index.html
//   pr-3.preview.<domain>/logo.svg   -> /pr-3/logo.svg
//   pr-3.preview.<domain>/api/visits -> /visits (sent to API Gateway)
function handler(event) {
  var request = event.request;
  var uri = request.uri;
  var folder = request.headers.host ? request.headers.host.value.split(".")[0] : "";

  if (!/^pr-[0-9]+$/.test(folder)) {
    return { statusCode: 404, statusDescription: "Not Found" };
  }

  if (uri.startsWith("/api/")) {
    request.uri = uri.slice(4);
    return request;
  }

  if (uri.endsWith("/")) {
    uri += "index.html";
  } else if (!uri.split("/").pop().includes(".")) {
    uri += "/index.html";
  }

  request.uri = "/" + folder + uri;
  return request;
}
