package com.ecnu.lostfound.auth.exception;

public class EmailAlreadyExistsException extends RuntimeException {

    public EmailAlreadyExistsException(String email) {
        super("邮箱已被注册：" + email);
    }
}
