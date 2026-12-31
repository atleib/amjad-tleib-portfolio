// CloudFront Function (viewer request).
// 1. Redirects www.<domain> to the bare domain (301), keeping the path and query.
// 2. Serves folder index files:
//      /            -> /index.html  (also covered by default_root_object)
//      /about/      -> /about/index.html
//      /about       -> /about/index.html
//      /logo.svg    -> unchanged
function handler(event) {
  var request = event.request;
  var uri = request.uri;
  var host = request.headers.host ? request.headers.host.value : "";

  if (host.startsWith("www.")) {
    var query = Object.keys(request.querystring)
      .map(function (key) {
        var param = request.querystring[key];
        var values = param.multiValue ? param.multiValue : [param];
        return values
          .map(function (v) {
            return v.value === "" ? key : key + "=" + v.value;
          })
          .join("&");
      })
      .join("&");

    return {
      statusCode: 301,
      statusDescription: "Moved Permanently",
      headers: {
        location: { value: "https://" + host.slice(4) + uri + (query ? "?" + query : "") },
      },
    };
  }

  if (uri.endsWith("/")) {
    request.uri = uri + "index.html";
  } else if (!uri.split("/").pop().includes(".")) {
    request.uri = uri + "/index.html";
  }

  return request;
}
