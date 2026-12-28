FROM nginxinc/nginx-unprivileged:stable-alpine
COPY achievements-phone.jpg achievements.jpg coach-phone.jpg coach.jpg dan.webp progress-phone.jpg progress.jpg psc.png results-phone.jpg results.jpg training-phone.jpg training.jpg /usr/share/nginx/html/
COPY marketing.js marketing.css index.html style.css privacy.html consent.js 400.ttf 700.ttf OFL.txt logo.png table.jpg 8balliq-share.jpg robots.txt sitemap.xml /usr/share/nginx/html/
# Only the public www hostname redirects. Preserve the original path and query.
USER root
RUN echo 'server { listen 8080; server_name www.8balliq.com; return 301 https://8balliq.com$request_uri; }' > /etc/nginx/conf.d/zz-www.conf
USER nginx
RUN nginx -t
EXPOSE 8080
# Staging only
USER root
RUN sed -i '/http *{/a\    add_header X-Robots-Tag "noindex, nofollow, noarchive" always;' /etc/nginx/nginx.conf && nginx -t
USER nginx
