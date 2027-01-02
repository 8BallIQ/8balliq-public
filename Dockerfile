FROM node:22-alpine AS api
WORKDIR /app
RUN npm install --ignore-scripts --no-audit --no-fund --omit=dev geoip-country@5.0.202612300343 pg@8.16.3 google-auth-library@9.15.1
COPY launch.cjs marketing-report.cjs seo-result.cjs ./
COPY marketing-report.test.cjs /app/marketing-report.test.cjs
RUN node --test marketing-report.test.cjs && rm /app/marketing-report.test.cjs
RUN node --check launch.cjs && node -e "require('./launch.cjs'); if(require('geoip-country').lookup('8.8.8.8')?.country!=='US') process.exit(1)"
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY daily-marketing-v1.png launch-welcome-v2.png launch-alert-v2.png dan-signature.png break-run.jpg break-run-phone.jpg tennis-level-4.jpg tennis-level-4.mp4 achievements-phone.jpg achievements.jpg coach-phone.jpg coach.jpg dan.webp progress-phone.jpg progress.jpg psc.png results-phone.jpg results.jpg training-phone.jpg training.jpg /usr/share/nginx/html/
COPY public.conf /etc/nginx/conf.d/default.conf
COPY shared-landing.html ad-landing.html ad-landing.css ad-landing.js performance-full.png /usr/share/nginx/html/
COPY join.js join.css features.html iq-engine.html pricing.html marketing.js marketing.css index.html style.css privacy.html consent.js 400.ttf 700.ttf OFL.txt logo.png table.jpg 8balliq-share.jpg robots.txt sitemap.xml /usr/share/nginx/html/
# Only the public www hostname redirects. Preserve the original path and query.
COPY --from=api /app/ /app/
COPY --from=api /usr/local/bin/node /usr/local/bin/node
COPY --from=api /usr/lib/libstdc++.so.6* /usr/lib/
COPY --from=api /usr/lib/libgcc_s.so.1 /usr/lib/
USER root
RUN echo 'server { listen 8080; server_name www.8balliq.com; return 301 https://8balliq.com$request_uri; }' > /etc/nginx/conf.d/zz-www.conf
USER nginx
RUN nginx -t && node -e "require('/app/launch.cjs')"
EXPOSE 8080

CMD ["node","/app/launch.cjs"]
