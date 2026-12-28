FROM nginxinc/nginx-unprivileged:stable-alpine
COPY index.html style.css 400.ttf 700.ttf OFL.txt logo.png table.jpg /usr/share/nginx/html/
EXPOSE 8080
