FROM nginxinc/nginx-unprivileged:stable-alpine
COPY index.html style.css privacy.html consent.js 400.ttf 700.ttf OFL.txt logo.png table.jpg 8balliq-share.jpg robots.txt sitemap.xml /usr/share/nginx/html/
# Only the public www hostname redirects. Preserve the original path and query.
USER root
RUN echo 'server { listen 8080; server_name www.8balliq.com; return 301 https://8balliq.com$request_uri; }' > /etc/nginx/conf.d/zz-www.conf
USER nginx
RUN nginx -t
EXPOSE 8080
