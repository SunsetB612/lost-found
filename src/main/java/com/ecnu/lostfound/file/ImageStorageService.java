package com.ecnu.lostfound.file;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.UUID;

@Service
public class ImageStorageService {

    private final Path uploadRoot;

    public ImageStorageService(@Value("${app.upload-dir:./uploads}") String uploadDir) {
        this.uploadRoot = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    public String store(MultipartFile image) {
        if (image == null || image.isEmpty()) {
            return null;
        }

        String extension = resolveExtension(image.getContentType());
        if (extension == null) {
            throw new IllegalArgumentException("仅支持 JPG、PNG 和 WebP 图片");
        }

        String filename = UUID.randomUUID().toString().replace("-", "") + extension;
        Path target = uploadRoot.resolve(filename).normalize();
        if (!target.startsWith(uploadRoot)) {
            throw new IllegalArgumentException("图片文件名不合法");
        }

        try {
            Files.createDirectories(uploadRoot);
            Files.copy(
                    image.getInputStream(),
                    target,
                    StandardCopyOption.REPLACE_EXISTING
            );
        } catch (IOException exception) {
            throw new IllegalStateException("图片保存失败", exception);
        }

        return "/uploads/" + filename;
    }

    public void delete(String imageUrl) {
        if (!StringUtils.hasText(imageUrl)
                || !imageUrl.startsWith("/uploads/")) {
            return;
        }

        String filename = imageUrl.substring("/uploads/".length());
        Path target = uploadRoot.resolve(filename).normalize();
        if (!target.startsWith(uploadRoot)) {
            return;
        }

        try {
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
            // A failed cleanup should not break the item update.
        }
    }

    private String resolveExtension(String contentType) {
        if (contentType == null) {
            return null;
        }
        return switch (contentType.toLowerCase(Locale.ROOT)) {
            case MediaType.IMAGE_JPEG_VALUE -> ".jpg";
            case MediaType.IMAGE_PNG_VALUE -> ".png";
            case "image/webp" -> ".webp";
            default -> null;
        };
    }
}
