export default function InputError({ message, className = '', ...props }) {
    return message ? (
        <p
            {...props}
            className={'text-sm text-[#B3261E] ' + className}
        >
            {message}
        </p>
    ) : null;
}
