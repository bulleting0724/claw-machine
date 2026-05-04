ARG NGINX_IMAGE=nginx:1.27-alpine
FROM ${NGINX_IMAGE}

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/index.html
COPY styles.css /usr/share/nginx/html/styles.css
COPY manifest.webmanifest /usr/share/nginx/html/manifest.webmanifest
COPY src /usr/share/nginx/html/src

EXPOSE 80
