use std::fs::File;
use std::io::Read;

use hyper::header::CONTENT_TYPE;
use hyper::{Body, Request, Response};

use crate::http_util;
use crate::server::http::Handler;
use octobot_lib::errors::Result;

pub struct HtmlHandler {
    path: String,
    contents: String,
    content_type: String,
}

impl HtmlHandler {
    pub fn new(path: &str, contents: &str) -> Box<HtmlHandler> {
        let content_type = Self::detect_content_type(path);
        Box::new(HtmlHandler {
            path: path.into(),
            contents: contents.into(),
            content_type,
        })
    }

    fn detect_content_type(path: &str) -> String {
        if path.ends_with(".js") {
            "application/javascript".to_string()
        } else if path.ends_with(".css") {
            "text/css".to_string()
        } else {
            "text/html".to_string()
        }
    }

    pub fn contents(&self) -> String {
        if http_util::is_dev_mode() && !self.path.is_empty() {
            let mut file_contents = String::new();
            let mut file = match File::open(format!("octobot/src/assets/build/{}", self.path)) {
                Ok(f) => f,
                Err(e) => return format!("Error opening file: {}", e),
            };
            if let Err(e) = file.read_to_string(&mut file_contents) {
                return format!("Error reading file: {}", e);
            }

            file_contents
        } else {
            self.contents.clone()
        }
    }
}

#[async_trait::async_trait]
impl Handler for HtmlHandler {
    async fn handle(&self, _: Request<Body>) -> Result<Response<Body>> {
        let mut resp = Response::new(Body::from(self.contents()));
        resp.headers_mut()
            .insert(CONTENT_TYPE, self.content_type.parse().unwrap());

        Ok(resp)
    }
}
