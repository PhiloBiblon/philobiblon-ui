package io.github.philobiblon.backend.error;

/** An anonymous request the wiki proxy does not forward; answered with 403. */
public class WikiProxyActionNotAllowedException extends WikibaseException {

    public static final String CODE = "action-not-allowed";

    public WikiProxyActionNotAllowedException(String message) {
        super(CODE, message);
    }
}
