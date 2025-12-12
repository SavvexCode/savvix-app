import React, { forwardRef, useImperativeHandle, useRef} from "react";
import { Player } from "@lottiefiles/react-lottie-player";

/**
 * LottieButton
 * -animation: local path or url to json
 * -size: px
 * -moode: "loop" | "burst" ("burst plays single segment then settles")
 * -onClick call back
 */

const LottieButton = forwardRef(({ animation, size = 42,mode="burst",autoplay =false }, ref) => {
    const player = useRef(null);

    useImperativeHandle(ref, () => ({
        play: () => player.current?.play(),
        stop: () => player.current?.stop(),
        setDirection: (dir) => player.current?.setPlayerDirection?.(dir),
    }));

    const handleClick = () => {
        if (!player.current) return;

        if (mode === "burst") {
            //play once then pause on last frame

            player.current.stop();
            player.current.play();
            //if any segements playSegments can be called
        } else {
            //loop mode toggle play/pause
            player.current.play();
        }
    };
    return ( 
        <div
        style={{
            width: size,
            height: size,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            userSelect: "none",
        }}
        onClick={handleClick}>
            <player 
             ref={player}
             autoplay={autoplay}
             loop={mode === "loop"}
             src={animation}
             style={{ width: size, height: size }}
            />

        </div>
    );
});
export default LottieButton;