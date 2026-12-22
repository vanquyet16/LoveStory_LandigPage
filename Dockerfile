# Landing page tĩnh Love Story — phục vụ bằng nginx (dùng được trên Dokploy)
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html chinh-sach-quyen-rieng-tu.html dieu-khoan.html ho-tro.html xoa-tai-khoan.html 404.html robots.txt sitemap.xml favicon.ico /usr/share/nginx/html/
COPY assets /usr/share/nginx/html/assets
EXPOSE 80
