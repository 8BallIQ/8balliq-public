FROM nginxinc/nginx-unprivileged:stable-alpine
COPY index.html style.css privacy.html consent.js 400.ttf 700.ttf OFL.txt logo.png table.jpg 8balliq-share.jpg robots.txt sitemap.xml /usr/share/nginx/html/
EXPOSE 8080
